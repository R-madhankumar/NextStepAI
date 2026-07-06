interface Props {
  message: string;
}

export function ErrorBubble({ message }: Props) {
  return (
    <div className="row row-center">
      <div className="bubble bubble-error">{message}</div>
    </div>
  );
}
