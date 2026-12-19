# 112 — Histórico de Forex Tester en Backtest

> Status: **closed**

## Contexto

Backtest (specs 108, 109 y 110) reproduce las velas de un broker real, así que una sesión solo puede retroceder hasta donde llega el histórico de ese broker: la profundidad que dio su MT4 al sincronizarlo (spec 049). El usuario tiene histórico del EURUSD exportado de Forex Tester en `data/forextester/five/` — tres archivos CSV con precios de 5 decimales (5 minutos, 15 minutos y 1 hora) del 1 de enero de 2015 al 30 de noviembre de 2026 — y quiere practicar sobre esos años.

El histórico se carga como un proveedor de datos propio, que aparece como un broker más **solo en Backtest**. Las velas de los brokers reales se quedan como están: siguen viniendo solo de MT4.

Cómo son los archivos (comprobado en los archivos reales):

- Una línea de cabecera y después `EURUSD,20150101,2200,1.21038,1.21059,1.21036,1.21043,78850000` (ticker, fecha, hora, apertura, máximo, mínimo, cierre, volumen).
- Las horas son GMT. Frente a las velas guardadas de FTMO la misma hora cae 3 horas más tarde en verano y 2 en invierno (el 6 de julio de 2026 a las 05:00 GMT es la de las 08:00 de FTMO; el 19 de enero de 2026 a las 07:00 GMT es la de las 09:00), con precios iguales hasta el cuarto o quinto decimal.
- La carpeta superior `data/forextester/` tiene el mismo histórico con 4 decimales más archivos de 4 horas, diario y semanal. No se usan: 4 decimales son un pip, y esos tres archivos cortan el día a medianoche GMT (una vela corta de domingo), mientras que los brokers cierran el día a las 17:00 de Nueva York y no tienen vela de domingo.
- Hasta junio de 2026 los archivos no tienen las horas de la tarde del domingo: esas semanas empiezan el lunes a las 00:00 GMT, dos o tres horas después que la semana de los brokers.

## Capas afectadas

- backend · frontend

## Historias de usuario

- Como operador, quiero elegir el histórico de Forex Tester como broker en Backtest, para practicar sobre años que mis brokers no tienen.
- Como operador, quiero que sus gráficos corten los días como mis brokers, para que el gráfico diario que leo en Backtest sea el que leo al operar.
- Como operador, quiero que ese histórico no salga en el resto de la app, para que nunca se tome por un broker real.

## Criterios de aceptación

- AC 1. CUANDO el cargador se ejecuta sobre `data/forextester/five/` ENTONCES las velas del EURUSD de M5, M15, H1, H4, D1 y W1 se guardan con el nombre de broker `forextester`, y las velas de los demás brokers no se tocan.
- AC 2. CUANDO las velas se guardan ENTONCES su hora sigue la misma convención que las velas de los brokers (hora de apertura en hora del broker), de modo que un gráfico de `forextester` y uno de un broker real del mismo día enseñan las mismas horas.
- AC 3. CUANDO se guardan las velas de H4, D1 y W1 ENTONCES se construyen desde el archivo de 1 hora con el corte de los brokers (día que cierra a las 17:00 de Nueva York, sin vela de domingo), no se toman de archivos de 4 horas, diario y semanal.
- AC 4. CUANDO el cargador se ejecuta otra vez ENTONCES sustituye las velas de `forextester` de ese par y termina con las mismas velas (sin duplicados); SI falla a medias ENTONCES se quedan las velas que había.
- AC 5. CUANDO el cargador termina ENTONCES imprime, por temporalidad, el número de velas guardadas y la primera y la última fecha; una línea que no sabe leer detiene la carga con el archivo y el número de línea.
- AC 6. CUANDO el usuario abre Backtest ENTONCES `forextester` aparece en el selector de broker después de los brokers reales, con EURUSD como par, y una fecha (escrita o Random) puede ser cualquiera con velas en los gráficos visibles y en el paso, hasta enero de 2015.
- AC 7. CUANDO una sesión usa `forextester` ENTONCES avanzar y retroceder, las posiciones, las órdenes pendientes, los dibujos, guardar y reabrir funcionan como con un broker real.
- AC 8. CUANDO se abre una posición en `forextester` ENTONCES su spread es el que Backtest usaría para el EURUSD en un broker real; SI ningún broker real da uno ENTONCES la sesión se comporta como hoy con un par sin ticks.
- AC 9. CUANDO el usuario está en cualquier sitio fuera de Backtest (Charts, Positions, Orders, Accounts, Settings, Stats, Notebook, Watchlist, Swing, Engine) ENTONCES `forextester` no aparece, y `GET /health` no informa de él.
- AC 10. CUANDO `forextester` no tiene velas (el cargador nunca se ejecutó) ENTONCES no aparece en Backtest.

## Fuera de alcance

- Otros pares: solo hay archivos del EURUSD. El cargador toma el par de los archivos, así que otro par se carga después de la misma manera.
- Subir los archivos desde la app: la carga es un script que se lanza a mano.
- Mezclar fuentes en un mismo gráfico (un broker real continuado hacia atrás con velas de Forex Tester).
- Rellenar las horas de la tarde del domingo que los archivos no traen.
- Ticks, histórico de spread y volumen del proveedor.
- Subir los archivos CSV a git (150 MB): `data/forextester/` queda ignorado.
