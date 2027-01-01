import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="w-6">
      {children}
    </svg>
  );
}

/** Smaller, for taking away one word. */
export const TakeAwayIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" aria-hidden="true" className="w-4"><path d="M5 5l14 14M19 5 5 19" /></svg>;
export const CloseIcon = () => <Icon><path d="M5 5l14 14M19 5 5 19" /></Icon>;
export const MenuIcon = () => <Icon><path d="M4 9h16M4 16h16" /></Icon>;
export const MoonIcon = () => <Icon><path d="M20 14.5A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" /></Icon>;
/** Filled, so it can't be mistaken for the empty look of someone who is not logged in. */
export const PersonIcon = () => <Icon><g fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4.500 20a7.500 7.500 0 0 1 15 0z" /></g></Icon>;
export const CheckIcon = () => <Icon><path d="m5 12.500 4.500 4.500L19 7.500" /></Icon>;
export const BackIcon = () => <Icon><path d="M14 5l-7 7 7 7" /></Icon>;
export const NextIcon = () => <Icon><path d="M10 5l7 7-7 7" /></Icon>;
export const MailIcon = () => <Icon><rect x="3" y="5.500" width="18" height="13" rx="3" /><path d="m4 7.500 8 6 8-6" /></Icon>;
export const PhoneIcon = () => <Icon><path d="M5 4h3.500L10 8.500 8 10a12 12 0 0 0 6 6l1.500-2 4.500 1.500V19a1.500 1.500 0 0 1-1.500 1.500C10.500 20.500 3.500 13.500 3.500 5.500A1.500 1.500 0 0 1 5 4z" /></Icon>;
export const PauseIcon = () => <Icon><path d="M9 6v12M15 6v12" /></Icon>;
export const PlayIcon = () => <Icon><path d="M8 5.500v13l10.500-6.500z" /></Icon>;
export const MicIcon = () => <Icon><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></Icon>;
export const StopIcon = () => <Icon><rect x="7" y="7" width="10" height="10" rx="1.500" /></Icon>;
