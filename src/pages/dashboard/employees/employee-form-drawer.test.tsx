import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmployeeFormDrawer } from "./employee-form-drawer";

vi.mock("@/lib/react-query/admin-rbac-query", () => ({
  useCreateEmployee: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateEmployee: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe("EmployeeFormDrawer submit", () => {
  it("shows all required-field errors at once on an empty submit", () => {
    render(
      <EmployeeFormDrawer
        open
        onOpenChange={vi.fn()}
        employee={null}
        roles={[]}
        locations={[]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Create employee" }));

    expect(screen.getByText("Name is required.")).toBeInTheDocument();
    expect(screen.getByText("Email is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Temporary password must be at least 8 characters.")
    ).toBeInTheDocument();
  });
});
