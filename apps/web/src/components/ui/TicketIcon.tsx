interface TicketIconProps {
  size?: number;
  className?: string;
}

/**
 * Icons8 ticket icon — https://icons8.com/icon/9uox1GzRmq1x/ticket
 * Used everywhere a ticket/slot picking action is shown.
 */
export function TicketIcon({ size = 20, className = '' }: TicketIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="https://img.icons8.com/color/96/ticket.png"
      alt="ticket"
      width={size}
      height={size}
      className={className}
      style={{ display: 'inline-block', flexShrink: 0 }}
    />
  );
}
