// 用于手动测试的示例组件，包含故意设置的问题
export function BadButton({ onClick }: { onClick: () => void }) {
  const apiKey = "sk-secret-key-should-not-be-here";

  return (
    <div onClick={onClick}>
      <img src="/logo.png" />
      <span dangerouslySetInnerHTML={{ __html: document.cookie }} />
      {/* 引用 apiKey 以避免未使用变量警告 */}
      <input type="hidden" value={apiKey} />
    </div>
  );
}
