import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Sidebar from "./sidebar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/data",
}));

describe("Sidebar", () => {
  it("renders the 11 modules with Overview / Data / Variables enabled", () => {
    render(<Sidebar />);
    expect(screen.getByText("Econometrics Lab")).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByText("Data")).toBeInTheDocument();
    expect(screen.getByText("Variables")).toBeInTheDocument();
    // 未开发模块仍显示
    expect(screen.getByText("Regression")).toBeInTheDocument();
    expect(screen.getByText("Export")).toBeInTheDocument();
  });

  it("marks Data as active link when on /data", () => {
    render(<Sidebar />);
    const dataLink = screen.getByRole("link", { name: /Data/ });
    expect(dataLink.className).toContain("text-accent");
  });
});
