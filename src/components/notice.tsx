interface NoticeProps {
  title: string;
  children?: React.ReactNode;
}

/** The one way the page says there is nothing to show: empty, not found or failed. */
export function Notice({ title, children }: NoticeProps) {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-md animate-fade-in flex-col items-center gap-4 py-24 text-center"
    >
      <h2 className="text-xl font-medium text-balance">{title}</h2>
      {children}
    </div>
  );
}
