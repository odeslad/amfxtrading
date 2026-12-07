import styles from './EngineMark.module.css';

type EngineMarkState = 'opened' | 'managed' | 'released';

interface EngineMarkProps {
  state?: EngineMarkState;
}

const LABEL: Record<EngineMarkState, string> = {
  opened: 'Opened by the engine',
  managed: 'Managed by the engine',
  released: 'Opened by the engine · left to you',
};

// Spec 077: a trade, position or order opened by the engine; spec 085: grey once the engine lets it go.
export function EngineMark({ state = 'opened' }: EngineMarkProps) {
  const label = LABEL[state];
  return (
    <span className={`${styles.mark} ${state === 'released' ? styles.released : ''}`} title={label} aria-label={label} role="img">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      </svg>
    </span>
  );
}
