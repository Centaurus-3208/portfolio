import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Stat, TypeBadge } from "./ui";

describe("ui components", () => {
  it("renders TypeBadge with the type text", () => {
    render(<TypeBadge type="numeric" />);
    expect(screen.getByText("numeric")).toBeInTheDocument();
  });

  it("renders Stat with label, zh and value", () => {
    render(<Stat label="Observations" zh="观测数" value={300} />);
    expect(screen.getByText("300")).toBeInTheDocument();
    expect(screen.getByText("Observations")).toBeInTheDocument();
    expect(screen.getByText("观测数")).toBeInTheDocument();
  });
});
