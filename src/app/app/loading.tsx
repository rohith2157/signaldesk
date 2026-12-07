export default function WorkspaceLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-44 rounded-full bg-[#e6e9ee] dark:bg-[#1b1f2a]" />
          <div className="h-8 w-64 rounded-[10px] bg-[#e6e9ee] dark:bg-[#1b1f2a]" />
        </div>
        <div className="h-9 w-36 rounded-[10px] bg-[#e6e9ee] dark:bg-[#1b1f2a]" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-3 h-[420px] rounded-[14px] border border-[#e6e9ee] bg-white/80 p-4 dark:border-[#2a2a2a] dark:bg-[#111111]" />
        <div className="lg:col-span-5 h-[420px] rounded-[14px] border border-[#e6e9ee] bg-white/80 p-4 dark:border-[#2a2a2a] dark:bg-[#111111]" />
        <div className="lg:col-span-4 h-[420px] rounded-[14px] border border-[#e6e9ee] bg-white/80 p-4 dark:border-[#2a2a2a] dark:bg-[#111111]" />
      </div>
    </div>
  );
}
