"use client";
export default function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}>🖨 In đề (hoặc lưu PDF)</button>;
}
