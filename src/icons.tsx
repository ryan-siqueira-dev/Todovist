import type { SVGProps } from 'react'

type Props = SVGProps<SVGSVGElement>

const Icon = ({ children, ...props }: Props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
)

export const PlusIcon = (props: Props) => <Icon {...props}><path d="M12 5v14M5 12h14" /></Icon>
export const SearchIcon = (props: Props) => <Icon {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></Icon>
export const CheckIcon = (props: Props) => <Icon {...props}><path d="m5 12 4 4L19 6" /></Icon>
export const InboxIcon = (props: Props) => <Icon {...props}><path d="M4 4h16v16H4z" /><path d="M4 14h4l2 3h4l2-3h4" /></Icon>
export const TodayIcon = (props: Props) => <Icon {...props}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="M8 15h.01M12 15h.01M16 15h.01" /></Icon>
export const UpcomingIcon = (props: Props) => <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
export const CompletedIcon = (props: Props) => <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></Icon>
export const TrashIcon = (props: Props) => <Icon {...props}><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" /></Icon>
export const EditIcon = (props: Props) => <Icon {...props}><path d="m14 5 5 5M4 20l3.5-.7L19 7.8 16.2 5 4.7 16.5z" /></Icon>
export const MoreIcon = (props: Props) => <Icon {...props}><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></Icon>
export const CloseIcon = (props: Props) => <Icon {...props}><path d="m6 6 12 12M18 6 6 18" /></Icon>
export const CalendarIcon = (props: Props) => <Icon {...props}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></Icon>
export const SunIcon = (props: Props) => <Icon {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Icon>
export const MoonIcon = (props: Props) => <Icon {...props}><path d="M20 15.3A8.5 8.5 0 0 1 8.7 4a8.5 8.5 0 1 0 11.3 11.3Z" /></Icon>
export const MenuIcon = (props: Props) => <Icon {...props}><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
export const FlagIcon = (props: Props) => <Icon {...props}><path d="M5 21V4M5 5h11l-2 4 2 4H5" /></Icon>
export const DownloadIcon = (props: Props) => <Icon {...props}><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 19h14" /></Icon>
export const UploadIcon = (props: Props) => <Icon {...props}><path d="M12 16V4m0 0 4 4m-4-4L8 8M5 20h14" /></Icon>
export const InfoIcon = (props: Props) => <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Icon>
export const SettingsIcon = (props: Props) => <Icon {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></Icon>
