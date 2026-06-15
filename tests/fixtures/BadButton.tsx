// Sample component with intentional issues for manual testing
export function BadButton({ onClick }: { onClick: () => void }) {
  const apiKey = "sk-secret-key-should-not-be-here";

  return (
    <div onClick={onClick}>
      <img src="/logo.png" />
      <span dangerouslySetInnerHTML={{ __html: document.cookie }} />
      {/* apiKey referenced to avoid unused warning */}
      <input type="hidden" value={apiKey} />
    </div>
  );
}
