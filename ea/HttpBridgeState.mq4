#property copyright "HttpBridge"
#property version   "3.21"
#property strict

#import "kernel32.dll"
   int  CreateFileW(string name, int access, int share, int security, int creation, int flags, int htemplate);
   bool WriteFile(int handle, uchar &buf[], int toWrite, int &written[], int &ovlp[]);
   bool CloseHandle(int handle);
   int  CreateEventW(int security, int manualReset, int initialState, int name);
   int  WaitForSingleObject(int handle, uint ms);
   bool CancelIo(int handle);
   bool ResetEvent(int handle);
#import

input string BROKER_NAME   = "ftmo";
input string SYMBOLS       = "EURUSD,EURGBP,EURJPY,EURCAD,EURAUD,GBPUSD,GBPJPY,GBPCAD,GBPAUD,USDJPY,USDCAD,AUDUSD,AUDJPY,AUDCAD,CADJPY";
input int    RECENT_BARS   = 100;
input int    STATE_EVERY_S = 60;         // seconds between state updates (history, candles).
input int    POSITIONS_EVERY_S = 1;      // seconds between live position pushes over the pipe.
input int    ACCOUNT_EVERY_S = 1;        // seconds between live account pushes over the pipe.
input int    HISTORY_MAX    = 50;        // closed trades per history.json write (0 = no limit).
input bool   HISTORY_FULL_ON_START = true; // first history.json write after start exports every closed trade.
input int    HISTORY_MIN_GAP_S = 3;      // min seconds between history.json writes triggered by a history change.

bool g_historyFullPending = HISTORY_FULL_ON_START;

// ── Runtime config (config.json overrides inputs) ────────────────────────────
string g_brokerName  = "";
string g_symbolsRaw  = "";

// ── Pipe state ──────────────────────────────────────────────────────────────
string g_pipeName     = "";
int    g_pipe         = INVALID_HANDLE;
int    g_event        = INVALID_HANDLE;
int    g_ovlp[5];
int    g_timeouts     = 0;

// ── Timer state ──────────────────────────────────────────────────────────────
ulong  lastStateSend      = 0;
ulong  lastPositionsSend  = 0;
ulong  lastAccountSend    = 0;
int    g_lastPositionCount = -1;
int    g_lastHistoryTotal  = -1;
ulong  lastHistoryWrite    = 0;

// ── Symbol list ──────────────────────────────────────────────────────────────
string g_symbols[];
int    g_symbolCount = 0;

// ── Spec 104: current candle per pair × timeframe, kept by the EA between MT4 reads ──
#define TF_COUNT           6
#define CANDLE_READ_MS     1000
#define SLOW_PASS_MS       300
#define SLOW_LOG_EVERY_MS  10000
int      g_tfPeriods[TF_COUNT] = { PERIOD_M5, PERIOD_M15, PERIOD_H1, PERIOD_H4, PERIOD_D1, PERIOD_W1 };
string   g_tfKeys[TF_COUNT]    = { "m5", "m15", "h1", "h4", "d1", "w1" };
datetime g_cTime[];
double   g_cOpen[];
double   g_cHigh[];
double   g_cLow[];
ulong    lastCandleRead = 0;
ulong    lastSlowLog    = 0;
ulong    g_worstPassMs  = 0;
int      g_fileRound    = -1;   // next pair × timeframe candle file of the running round; -1 = idle

// ── Spec 104 task 3: one log line a minute with the timer rhythm and the pipe write times ──
#define PACE_LOG_EVERY_MS  60000
ulong    g_paceStart    = 0;
ulong    g_lastPassUs   = 0;
int      g_pacePasses   = 0;
ulong    g_paceGapMaxUs = 0;
ulong    g_passSumUs    = 0;
ulong    g_passMaxUs    = 0;
ulong    g_writeMaxUs   = 0;
int      g_writeFails   = 0;

// ── Spec 056: live config and the broker's symbol list ────────────────────────
#define CONFIG_CHECK_MS     5000
#define AVAILABLE_CHECK_MS  60000
long   g_configStamp      = 0;
ulong  lastConfigCheck    = 0;
int    g_availableCount   = -1;
ulong  lastAvailableCheck = 0;

#define GENERIC_WRITE          0x40000000
#define OPEN_EXISTING          3
#define FILE_ATTRIB_NORM       0x80
#define FILE_FLAG_OVERLAPPED   0x40000000
#define WAIT_OBJECT_0          0
#define WAIT_TIMEOUT_CODE      0x102
#define PIPE_WRITE_TIMEOUT_MS  8

// ────────────────────────────────────────────────────────────────────────────
// Symbol list parsing
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// Config loading (bridge/config.json overrides inputs; AccountCompany fallback)
// ────────────────────────────────────────────────────────────────────────────

string ExtractField(string json, string key) {
   int p = StringFind(json, "\"" + key + "\"");
   if (p < 0) return "";
   int colon = StringFind(json, ":", p);
   if (colon < 0) return "";
   p = colon + 1;

   while (p < StringLen(json)) {
      ushort c = StringGetCharacter(json, p);
      if (c == ' ' || c == '\t' || c == '\n' || c == '\r') p++;
      else break;
   }
   if (p >= StringLen(json)) return "";

   if (StringGetCharacter(json, p) == '"') {
      int start = p + 1;
      int end = StringFind(json, "\"", start);
      if (end < 0) return "";
      return StringSubstr(json, start, end - start);
   }

   int s = p;
   int e = StringFind(json, ",", s);
   if (e < 0) e = StringFind(json, "}", s);
   if (e < 0) e = StringLen(json);
   string v = StringSubstr(json, s, e - s);
   StringTrimLeft(v);
   StringTrimRight(v);
   return v;
}

// Both EAs read config.json, at the same moment when the terminal starts: share it, and retry a few
// times before giving up. Returns false when the file exists but could not be read; the caller keeps
// what it had (never the company name) and tries again later.
#define CONFIG_READ_TRIES 10
#define CONFIG_READ_WAIT_MS 200
bool g_configOk = false;

bool LoadConfig() {
   string broker = BROKER_NAME;
   string symbols = SYMBOLS;

   if (FileIsExist("bridge\\config.json")) {
      int handle = INVALID_HANDLE;
      for (int i = 0; i < CONFIG_READ_TRIES && handle == INVALID_HANDLE; i++) {
         handle = FileOpen("bridge\\config.json", FILE_READ | FILE_TXT | FILE_ANSI | FILE_SHARE_READ | FILE_SHARE_WRITE);
         if (handle == INVALID_HANDLE) Sleep(CONFIG_READ_WAIT_MS);
      }
      if (handle == INVALID_HANDLE) {
         Print("[STATE] WARN config.json exists but cannot be read (error ", GetLastError(), "); retrying later");
         return false;
      }
      string content = "";
      while (!FileIsEnding(handle)) content += FileReadString(handle);
      FileClose(handle);

      string b = ExtractField(content, "brokerName");
      string s = ExtractField(content, "symbols");
      if (StringLen(b) > 0) broker = b;
      if (StringLen(s) > 0) symbols = s;
      g_brokerName = broker;
      g_symbolsRaw = symbols;
      Print("[STATE] Config loaded from config.json | broker: ", g_brokerName, " | symbols from config: ", (StringLen(s) > 0));
      return true;
   }

   string company = AccountCompany();
   g_brokerName = StringLen(company) > 0 ? company : broker;
   g_symbolsRaw = symbols;
   Print("[STATE] No config.json — broker fallback: ", g_brokerName, " | symbols from input");
   return true;
}


// Spec 056: the backend rewrites config.json from Settings › Visibility; its modification time tells us.
long ConfigStamp() {
   if (!FileIsExist("bridge\\config.json")) return 0;
   return FileGetInteger("bridge\\config.json", FILE_MODIFY_DATE);
}

// Every symbol streamed must be in Market Watch to get ticks.
void SelectSymbols() {
   for (int i = 0; i < g_symbolCount; i++) SymbolSelect(g_symbols[i], true);
}

// The full symbol list of the broker (not only Market Watch), rewritten when its size changes.
void WriteAvailableSymbols() {
   int total = SymbolsTotal(false);
   if (total == g_availableCount) return;
   string j = "{\"symbols\":[";
   for (int i = 0; i < total; i++) {
      if (i > 0) j += ",";
      j += "\"" + SymbolName(i, false) + "\"";
   }
   j += "]}";
   WriteFile("symbols-available.json", j);
   g_availableCount = total;
   Print("[STATE] Broker symbols written | count: ", total);
}

// New pairs start streaming within CONFIG_CHECK_MS; the pipe keeps its name (brokerName never changes here).
// Also retries a config.json that could not be read at start: once it is, the pipe moves to the
// broker name it gives (the start could only use the inputs).
void ReloadConfigIfChanged() {
   long stamp = ConfigStamp();
   if (stamp == g_configStamp && g_configOk) return;
   string pipeBroker = g_brokerName;
   if (!LoadConfig()) return;
   g_configStamp = stamp;
   if (!g_configOk) {
      g_configOk = true;
      if (g_brokerName != pipeBroker) {
         g_pipeName = "\\\\.\\pipe\\mt4tick_" + g_brokerName;
         PipeClose();
         Print("[STATE] config.json read late | pipe now for broker: ", g_brokerName);
      }
   } else {
      g_brokerName = pipeBroker;
   }
   ParseSymbols();
   SelectSymbols();
   Print("[STATE] config.json changed | symbols: ", g_symbolsRaw, " | symbol count: ", g_symbolCount);
}

void ParseSymbols() {
   string raw = g_symbolsRaw;
   g_symbolCount = 0;
   ArrayResize(g_symbols, 0);

   int start = 0;
   for (int i = 0; i <= StringLen(raw); i++) {
      if (i == StringLen(raw) || StringGetCharacter(raw, i) == ',') {
         string sym = StringSubstr(raw, start, i - start);
         StringTrimLeft(sym);
         StringTrimRight(sym);
         if (StringLen(sym) > 0) {
            ArrayResize(g_symbols, g_symbolCount + 1);
            g_symbols[g_symbolCount] = sym;
            g_symbolCount++;
         }
         start = i + 1;
      }
   }
   ResetCandles();
}

// The pair list changed: forget every candle and read them all from MT4 on the next pass.
void ResetCandles() {
   int size = g_symbolCount * TF_COUNT;
   ArrayResize(g_cTime, size);
   ArrayResize(g_cOpen, size);
   ArrayResize(g_cHigh, size);
   ArrayResize(g_cLow,  size);
   if (size > 0) {
      ArrayInitialize(g_cTime, 0);
      ArrayInitialize(g_cOpen, 0);
      ArrayInitialize(g_cHigh, 0);
      ArrayInitialize(g_cLow,  0);
   }
   lastCandleRead = 0;
}

void ReadCandles(int symbolIndex) {
   string sym = g_symbols[symbolIndex];
   for (int k = 0; k < TF_COUNT; k++) {
      int c = symbolIndex * TF_COUNT + k;
      g_cTime[c] = iTime(sym, g_tfPeriods[k], 0);
      g_cOpen[c] = iOpen(sym, g_tfPeriods[k], 0);
      g_cHigh[c] = iHigh(sym, g_tfPeriods[k], 0);
      g_cLow[c]  = iLow(sym,  g_tfPeriods[k], 0);
   }
}

// Between MT4 reads the bid stretches the candle; once the server clock passes the candle's
// length a new one opens at the bid, aligned on the previous one (MT4 corrects it within 1 s).
void AdvanceCandles(int symbolIndex, double bid, datetime server) {
   if (bid <= 0) return;
   for (int k = 0; k < TF_COUNT; k++) {
      int c = symbolIndex * TF_COUNT + k;
      if (g_cTime[c] <= 0) continue;
      int length = g_tfPeriods[k] * 60;
      if (server >= g_cTime[c] + length) {
         g_cTime[c] += (datetime)(((server - g_cTime[c]) / length) * length);
         g_cOpen[c] = bid;
         g_cHigh[c] = bid;
         g_cLow[c]  = bid;
         continue;
      }
      if (bid > g_cHigh[c]) g_cHigh[c] = bid;
      if (bid < g_cLow[c])  g_cLow[c]  = bid;
   }
}

void AddTimeframe(string &batch, int c, string key) {
   StringAdd(batch, ",\"" + key + "_time\":" + IntegerToString((long)g_cTime[c] * 1000));
   StringAdd(batch, ",\"" + key + "_open\":" + DoubleToString(g_cOpen[c], 5));
   StringAdd(batch, ",\"" + key + "_high\":" + DoubleToString(g_cHigh[c], 5));
   StringAdd(batch, ",\"" + key + "_low\":"  + DoubleToString(g_cLow[c], 5));
}

void NoteSlowPass(ulong startedUs) {
   ulong passMs = (GetMicrosecondCount() - startedUs) / 1000;
   if (passMs > SLOW_PASS_MS && passMs > g_worstPassMs) g_worstPassMs = passMs;
   ulong now = GetTickCount();
   if (g_worstPassMs > 0 && now - lastSlowLog >= SLOW_LOG_EVERY_MS) {
      Print("[STATE] Slow pass ", g_worstPassMs, " ms | broker: ", g_brokerName);
      g_worstPassMs = 0;
      lastSlowLog = now;
   }
}

void NotePace(ulong startedUs) {
   ulong endUs  = GetMicrosecondCount();
   ulong passUs = endUs - startedUs;
   if (g_lastPassUs > 0 && startedUs - g_lastPassUs > g_paceGapMaxUs) g_paceGapMaxUs = startedUs - g_lastPassUs;
   g_lastPassUs = startedUs;
   g_pacePasses++;
   g_passSumUs += passUs;
   if (passUs > g_passMaxUs) g_passMaxUs = passUs;

   ulong now = GetTickCount();
   if (g_paceStart == 0) { g_paceStart = now; return; }
   if (now - g_paceStart < PACE_LOG_EVERY_MS) return;

   Print("[PACE] passes: ", g_pacePasses, " in ", (now - g_paceStart), " ms",
         " | gap max: ", g_paceGapMaxUs / 1000, " ms",
         " | pass avg: ", DoubleToString((double)g_passSumUs / g_pacePasses / 1000.0, 1), " ms",
         " | pass max: ", g_passMaxUs / 1000, " ms",
         " | pipe write max: ", DoubleToString(g_writeMaxUs / 1000.0, 1), " ms",
         " | pipe fails: ", g_writeFails,
         " | broker: ", g_brokerName);
   g_paceStart = now;
   g_pacePasses = 0; g_paceGapMaxUs = 0; g_passSumUs = 0; g_passMaxUs = 0;
   g_writeMaxUs = 0; g_writeFails = 0;
}

// ────────────────────────────────────────────────────────────────────────────
// Pipe management
// ────────────────────────────────────────────────────────────────────────────

void PipeClose() {
   if (g_pipe != INVALID_HANDLE) {
      CancelIo(g_pipe);
      CloseHandle(g_pipe);
      g_pipe = INVALID_HANDLE;
      Print("[PIPE] Disconnected | broker: ", g_brokerName);
   }
}

bool PipeConnect() {
   PipeClose();
   int flags = FILE_ATTRIB_NORM | FILE_FLAG_OVERLAPPED;
   g_pipe = CreateFileW(g_pipeName, GENERIC_WRITE, 0, 0, OPEN_EXISTING, flags, 0);
   if (g_pipe != INVALID_HANDLE) {
      g_timeouts    = 0;
      Print("[PIPE] Connected | broker: ", g_brokerName);
   } else {
      Print("[PIPE] Connection failed | broker: ", g_brokerName, " | backend running?");
   }
   return g_pipe != INVALID_HANDLE;
}

bool PipeWrite(string data) {
   ulong now = GetTickCount();

   if (g_pipe == INVALID_HANDLE) {
      if (!PipeConnect()) return false;
   }

   uchar buf[];
   int   written[];
   ArrayResize(written, 1);
   StringToCharArray(data, buf, 0, StringLen(data));

   ArrayInitialize(g_ovlp, 0);
   g_ovlp[4] = g_event;
   ResetEvent(g_event);

   ulong writeStartUs = GetMicrosecondCount();
   WriteFile(g_pipe, buf, ArraySize(buf), written, g_ovlp);

   uint result = (uint)WaitForSingleObject(g_event, PIPE_WRITE_TIMEOUT_MS);
   ulong writeUs = GetMicrosecondCount() - writeStartUs;
   if (writeUs > g_writeMaxUs) g_writeMaxUs = writeUs;
   if (result != WAIT_OBJECT_0) g_writeFails++;

   if (result == WAIT_OBJECT_0) {
      g_timeouts = 0;
      return true;
   }

   CancelIo(g_pipe);
   g_timeouts++;

   if (result == WAIT_TIMEOUT_CODE)
      Print("[PIPE] Write timeout #", g_timeouts, " | broker: ", g_brokerName);
   else
      Print("[PIPE] Wait failed | result=", result, " | broker: ", g_brokerName);

   if (g_timeouts >= 3) {
      Print("[PIPE] Dead after ", g_timeouts, " timeouts — reconnecting | broker: ", g_brokerName);
      PipeClose();
      g_timeouts = 0;
   }

   return false;
}

// ────────────────────────────────────────────────────────────────────────────
// Init / Deinit
// ────────────────────────────────────────────────────────────────────────────

int OnInit() {
   g_configOk = LoadConfig();
   ParseSymbols();
   SelectSymbols();
   g_configStamp = ConfigStamp();
   WriteAvailableSymbols();
   g_pipeName = "\\\\.\\pipe\\mt4tick_" + g_brokerName;
   g_event = CreateEventW(0, 1, 0, 0);
   EventSetMillisecondTimer(100);

   Print("[STATE] HttpBridgeState v3.21 | broker: ", g_brokerName,
         " | symbols: ", g_symbolsRaw,
         " | symbol count: ", g_symbolCount,
         " | state every: ", STATE_EVERY_S, "s",
         " | history max: ", HISTORY_MAX,
         " | full history on start: ", HISTORY_FULL_ON_START);

   Print("[STATE] Writing historical candles (", g_symbolCount, " symbols × 6 timeframes × all available bars)...");
   for (int i = 0; i < g_symbolCount; i++) {
      WriteHistoricalCandles(g_symbols[i], PERIOD_M5,  999999);
      WriteHistoricalCandles(g_symbols[i], PERIOD_M15, 999999);
      WriteHistoricalCandles(g_symbols[i], PERIOD_H1,  999999);
      WriteHistoricalCandles(g_symbols[i], PERIOD_H4,  999999);
      WriteHistoricalCandles(g_symbols[i], PERIOD_D1,  999999);
      WriteHistoricalCandles(g_symbols[i], PERIOD_W1,  999999);
   }

   // Spec 104: history.json is written here and then only when the account history changes.
   WriteHistory();
   WriteAccount();
   lastStateSend = (ulong)GetTickCount();
   Print("[STATE] Init complete | ready to stream ticks");
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason) {
   EventKillTimer();
   PipeClose();
   if (g_event != INVALID_HANDLE) { CloseHandle(g_event); g_event = INVALID_HANDLE; }
   Print("[STATE] Stopped | reason: ", reason);
}

// ────────────────────────────────────────────────────────────────────────────
// Pace — the first timer event starts the EA's own 100 ms loop (spec 104):
// MT4 dropped timer events for seconds while the EA sat idle.
// ────────────────────────────────────────────────────────────────────────────

#define PASS_EVERY_MS  100

void OnTimer() {
   EventKillTimer();
   while (!IsStopped()) {
      ulong startedUs = GetMicrosecondCount();
      RefreshRates();
      RunPass(startedUs);
      int restMs = PASS_EVERY_MS - (int)((GetMicrosecondCount() - startedUs) / 1000);
      Sleep(MathMax(restMs, 1));
   }
}

void RunPass(ulong startedUs) {
   ulong now = GetTickCount();

   if (now - lastConfigCheck >= CONFIG_CHECK_MS) { lastConfigCheck = now; ReloadConfigIfChanged(); }
   if (now - lastAvailableCheck >= AVAILABLE_CHECK_MS) { lastAvailableCheck = now; WriteAvailableSymbols(); }

   // ── Tick batch: all symbols every 100ms; candles read from MT4 once a second (spec 104) ──
   bool     readCandles  = lastCandleRead == 0 || now - lastCandleRead >= CANDLE_READ_MS;
   if (readCandles) lastCandleRead = now;
   datetime server       = TimeCurrent();
   int      brokerOffset = (int)(server - TimeGMT());
   string   timeMs       = IntegerToString((long)TimeGMT() * 1000);
   string   batch        = "[";

   for (int i = 0; i < g_symbolCount; i++) {
      string sym = g_symbols[i];
      double bid = MarketInfo(sym, MODE_BID);
      double ask = MarketInfo(sym, MODE_ASK);
      if (readCandles) ReadCandles(i);
      else AdvanceCandles(i, bid, server);

      if (i > 0) StringAdd(batch, ",");
      StringAdd(batch, "{\"symbol\":\"" + sym + "\"");
      StringAdd(batch, ",\"bid\":" + DoubleToString(bid, 5));
      StringAdd(batch, ",\"ask\":" + DoubleToString(ask, 5));
      StringAdd(batch, ",\"time\":" + timeMs);
      StringAdd(batch, ",\"broker_offset\":" + IntegerToString(brokerOffset));
      for (int k = 0; k < TF_COUNT; k++) AddTimeframe(batch, i * TF_COUNT + k, g_tfKeys[k]);
      StringAdd(batch, "}");
   }
   StringAdd(batch, "]\n");

   PipeWrite(batch);

   // ── Live positions over the pipe every POSITIONS_EVERY_S ─────────────────
   if (now - lastPositionsSend >= (ulong)(POSITIONS_EVERY_S * 1000)) {
      lastPositionsSend = now;
      PipeWrite("{\"type\":\"positions\",\"positions\":" + BuildPositionsJson(OrdersTotal()) + "}\n");
   }

   // ── Live account over the pipe every ACCOUNT_EVERY_S ─────────────────────
   if (now - lastAccountSend >= (ulong)(ACCOUNT_EVERY_S * 1000)) {
      lastAccountSend = now;
      PipeWrite("{\"type\":\"account\"," + BuildAccountJson() + "}\n");
   }

   // ── history.json as soon as the account history changes (a close, a deposit) ──
   if (g_lastHistoryTotal >= 0 && OrdersHistoryTotal() != g_lastHistoryTotal
       && now - lastHistoryWrite >= (ulong)(HISTORY_MIN_GAP_S * 1000)) {
      Print("[STATE] History changed | orders: ", OrdersHistoryTotal(), " | broker: ", g_brokerName);
      WriteHistory();
   }

   // ── Spec 104: every STATE_EVERY_S a round writes account.json, then one candle file per pass ──
   if (g_fileRound >= 0) {
      WriteNextCandleFile();
   } else if (now - lastStateSend >= (ulong)(STATE_EVERY_S * 1000)) {
      lastStateSend = now;
      WriteAccount();
      int posCount = OrdersTotal();
      if (posCount != g_lastPositionCount) {
         Print("[STATE] Positions changed | open: ", posCount, " | broker: ", g_brokerName);
         g_lastPositionCount = posCount;
      }
      g_fileRound = 0;
   }

   NoteSlowPass(startedUs);
   NotePace(startedUs);
}

// ────────────────────────────────────────────────────────────────────────────
// State writers
// ────────────────────────────────────────────────────────────────────────────

// One pair × timeframe file per call; the round ends after the last one.
void WriteNextCandleFile() {
   if (g_fileRound >= g_symbolCount * TF_COUNT) { g_fileRound = -1; return; }
   WriteHistoricalCandles(g_symbols[g_fileRound / TF_COUNT], g_tfPeriods[g_fileRound % TF_COUNT], RECENT_BARS);
   g_fileRound++;
   if (g_fileRound >= g_symbolCount * TF_COUNT) g_fileRound = -1;
}

string BuildAccountJson() {
   string j = "";
   j += "\"balance\":"    + DoubleToString(AccountBalance(), 2)    + ",";
   j += "\"equity\":"     + DoubleToString(AccountEquity(), 2)     + ",";
   j += "\"profit\":"     + DoubleToString(AccountProfit(), 2)     + ",";
   j += "\"margin\":"     + DoubleToString(AccountMargin(), 2)     + ",";
   j += "\"freeMargin\":" + DoubleToString(AccountFreeMargin(), 2) + ",";
   j += "\"leverage\":"   + IntegerToString(AccountLeverage())     + ",";
   j += "\"currency\":\"" + AccountCurrency()                      + "\",";
   j += "\"name\":\""     + AccountName()                         + "\",";
   j += "\"number\":"     + IntegerToString(AccountNumber());
   return j;
}

void WriteAccount() {
   WriteFile("account.json", "{" + BuildAccountJson() + "}");
}

string BuildPositionsJson(int total) {
   string j = "[";
   int count = 0;
   for (int i = 0; i < total; i++) {
      if (!OrderSelect(i, SELECT_BY_POS, MODE_TRADES)) continue;
      if (count > 0) j += ",";
      j += "{";
      j += "\"ticket\":"     + IntegerToString(OrderTicket())       + ",";
      j += "\"symbol\":\""   + OrderSymbol()                       + "\",";
      j += "\"type\":"       + IntegerToString(OrderType())         + ",";
      j += "\"lots\":"       + DoubleToString(OrderLots(), 2)       + ",";
      j += "\"openPrice\":"  + DoubleToString(OrderOpenPrice(), 5)  + ",";
      j += "\"sl\":"         + DoubleToString(OrderStopLoss(), 5)   + ",";
      j += "\"tp\":"         + DoubleToString(OrderTakeProfit(), 5) + ",";
      j += "\"profit\":"     + DoubleToString(OrderProfit(), 2)     + ",";
      j += "\"swap\":"       + DoubleToString(OrderSwap(), 2)       + ",";
      j += "\"commission\":" + DoubleToString(OrderCommission(), 2) + ",";
      j += "\"magic\":"      + IntegerToString(OrderMagicNumber())  + ",";
      j += "\"comment\":\""  + OrderComment()                      + "\",";
      j += "\"openTime\":\"" + TimeToString(OrderOpenTime())        + "\"";
      j += "}";
      count++;
   }
   j += "]";
   return j;
}

void WriteHistory() {
   string j = "[";
   int total = OrdersHistoryTotal(), count = 0;
   int limit = (g_historyFullPending || HISTORY_MAX <= 0) ? total : HISTORY_MAX;
   if (g_historyFullPending) {
      Print("[STATE] Full history export: ", total, " orders visible in Account History");
      g_historyFullPending = false;
   }
   for (int i = total - 1; i >= 0 && count < limit; i--) {
      if (!OrderSelect(i, SELECT_BY_POS, MODE_HISTORY)) continue;
      int type = OrderType();
      // Trades plus balance (6) and credit (7) operations: deposits, withdrawals,
      // adjustments. MQL4 has no named constants for those two types.
      if (type != OP_BUY && type != OP_SELL && type != 6 && type != 7) continue;
      if (count > 0) j += ",";
      j += "{";
      j += "\"ticket\":"      + IntegerToString(OrderTicket())        + ",";
      j += "\"symbol\":\""    + OrderSymbol()                        + "\",";
      j += "\"type\":"        + IntegerToString(OrderType())          + ",";
      j += "\"lots\":"        + DoubleToString(OrderLots(), 2)        + ",";
      j += "\"openPrice\":"   + DoubleToString(OrderOpenPrice(), 5)   + ",";
      j += "\"closePrice\":"  + DoubleToString(OrderClosePrice(), 5)  + ",";
      j += "\"sl\":"          + DoubleToString(OrderStopLoss(), 5)    + ",";
      j += "\"tp\":"          + DoubleToString(OrderTakeProfit(), 5)  + ",";
      j += "\"profit\":"      + DoubleToString(OrderProfit(), 2)      + ",";
      j += "\"swap\":"        + DoubleToString(OrderSwap(), 2)        + ",";
      j += "\"commission\":"  + DoubleToString(OrderCommission(), 2)  + ",";
      j += "\"magic\":"       + IntegerToString(OrderMagicNumber())   + ",";
      j += "\"comment\":\""   + OrderComment()                       + "\",";
      j += "\"openTime\":\""  + TimeToString(OrderOpenTime())         + "\",";
      j += "\"closeTime\":\"" + TimeToString(OrderCloseTime())        + "\"";
      j += "}";
      count++;
   }
   j += "]";
   WriteFile("history.json", j);
   g_lastHistoryTotal = total;
   lastHistoryWrite = GetTickCount();
}

string PeriodToLabel(int period) {
   if (period == PERIOD_M5)  return "M5";
   if (period == PERIOD_M15) return "M15";
   if (period == PERIOD_H1)  return "H1";
   if (period == PERIOD_H4)  return "H4";
   if (period == PERIOD_D1)  return "D1";
   if (period == PERIOD_W1)  return "W1";
   return "M15";
}

void WriteHistoricalCandles(string sym, int period, int maxBars) {
   int    total        = iBars(sym, period);
   int    limit        = MathMin(total - 1, maxBars);
   int    brokerOffset = (int)(TimeCurrent() - TimeGMT());
   string label        = PeriodToLabel(period);
   string filename     = "bridge\\candles_" + sym + "_" + label + ".json";

   int handle = FileOpen(filename, FILE_WRITE | FILE_TXT | FILE_ANSI);
   if (handle == INVALID_HANDLE) {
      Print("[STATE] ERROR: could not write candles file: ", filename);
      return;
   }

   FileWriteString(handle, "{\"brokerOffset\":" + IntegerToString(brokerOffset) + ",\"candles\":[");

   for (int i = limit; i >= 0; i--) {
      string entry = "{\"time\":"  + IntegerToString(iTime(sym, period, i))  +
                     ",\"open\":"  + DoubleToString(iOpen(sym,  period, i), 5) +
                     ",\"high\":"  + DoubleToString(iHigh(sym,  period, i), 5) +
                     ",\"low\":"   + DoubleToString(iLow(sym,   period, i), 5) +
                     ",\"close\":" + DoubleToString(iClose(sym, period, i), 5) + "}";
      if (i < limit) FileWriteString(handle, ",");
      FileWriteString(handle, entry);
   }

   FileWriteString(handle, "]}");
   FileClose(handle);
}

void WriteFile(string filename, string content) {
   int handle = FileOpen("bridge\\" + filename, FILE_WRITE | FILE_TXT | FILE_ANSI);
   if (handle == INVALID_HANDLE) {
      Print("[STATE] ERROR: could not write file: ", filename);
      return;
   }
   FileWriteString(handle, content);
   FileClose(handle);
}
