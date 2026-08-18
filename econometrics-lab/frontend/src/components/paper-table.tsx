import type { TableData } from "@/lib/api";

// 论文级表格：白底、黑字、Times New Roman、细横线、无竖线、小数位统一
function PaperFont({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`paper-font ${className}`} style={{ fontFamily: "'Times New Roman','Songti SC','Noto Serif SC',serif" }}>
      {children}
    </span>
  );
}

export default function PaperTable({ data, title, caption }: { data: TableData; title?: string; caption?: string }) {
  if (data.table_type === "regression") return <RegressionTable data={data} title={title} caption={caption} />;
  if (data.table_type === "descriptive") return <DescriptiveTable data={data} title={title} />;
  return <CorrelationTable data={data} title={title} />;
}

function TableFrame({ title, caption, children }: { title?: string; caption?: string; children: React.ReactNode }) {
  return (
    <div className="paper-font overflow-x-auto rounded border border-border bg-white px-8 py-6 text-black">
      {title && <h3 className="mb-4 text-center text-[17px] font-semibold">{title}</h3>}
      {children}
      {caption && <div className="mt-4 text-[13px] text-black/80">{caption}</div>}
    </div>
  );
}

function RegressionTable({ data, title, caption }: { data: Extract<TableData, { table_type: "regression" }>; title?: string; caption?: string }) {
  const header = ["Variable", ...data.model_names.map((_, i) => `(${i + 1})`)];
  return (
    <TableFrame title={title} caption={caption}>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr>
            <th className="border-b border-black px-3 pb-1.5 text-left font-medium">Variable</th>
            {data.model_names.map((_, i) => (
              <th key={i} className="border-b border-black px-3 pb-1.5 text-center font-medium">
                ({i + 1})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.variable}>
              <td className="border-b border-black/30 px-3 py-2">
                {row.variable === "const" ? "Constant" : row.variable}
              </td>
              {row.cells.map((cell, i) => (
                <td key={i} className="border-b border-black/30 px-3 py-2 text-center">
                  {cell ? (
                    <>
                      <div>{cell.coef}</div>
                      <div className="text-[13px] text-black/70">{cell.se}</div>
                    </>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
          {data.footer.map((f) => (
            <tr key={f.label}>
              <td className="px-3 py-1.5 text-left text-[13px] text-black/80">{f.label}</td>
              {f.values.map((v, i) => (
                <td key={i} className="px-3 py-1.5 text-center text-[13px]">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}

function DescriptiveTable({ data, title }: { data: Extract<TableData, { table_type: "descriptive" }>; title?: string }) {
  return (
    <TableFrame title={title}>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr>
            <th className="border-b border-black px-3 pb-1.5 text-left font-medium">Variable</th>
            {data.columns.map((c) => (
              <th key={c} className="border-b border-black px-3 pb-1.5 text-center font-medium">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.variable}>
              <td className="border-b border-black/30 px-3 py-2">{row.variable}</td>
              {data.columns.map((c) => (
                <td key={c} className="border-b border-black/30 px-3 py-2 text-center">{row.cells[c] ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}

function CorrelationTable({ data, title }: { data: Extract<TableData, { table_type: "correlation" }>; title?: string }) {
  return (
    <TableFrame title={title}>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr>
            <th className="border-b border-black px-3 pb-1.5 text-left font-medium">Variable</th>
            {data.variables.map((v) => (
              <th key={v} className="border-b border-black px-3 pb-1.5 text-center font-medium">{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.variable}>
              <td className="border-b border-black/30 px-3 py-2">{row.variable}</td>
              {row.cells.map((cell, i) => (
                <td key={i} className="border-b border-black/30 px-3 py-2 text-center">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
