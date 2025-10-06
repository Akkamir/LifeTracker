interface Props {
  title: string;
  children: React.ReactNode;
}

export default function InsightCard({ title, children }: Props) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <h3 className="text-sm font-medium text-gray-700">{title}</h3>
      <div className="mt-2 text-sm text-gray-800">{children}</div>
    </div>
  );
}



