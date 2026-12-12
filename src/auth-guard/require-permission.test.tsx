import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RequirePermission from "./require-permission";
import { useCan } from "@/hooks/use-can";

vi.mock("@/hooks/use-can", () => ({ useCan: vi.fn() }));

vi.mock("@/components/common/logo", () => ({ default: () => <div /> }));

vi.mock("@/components/common/loading-screen", () => ({
  default: () => <div>LOADING</div>,
}));

vi.mock("@/pages/dashboard/forbidden", () => ({
  default: () => <div>FORBIDDEN</div>,
}));

const renderGuard = () =>
  render(
    <MemoryRouter>
      <RequirePermission permission="products.read">
        <div>PROTECTED</div>
      </RequirePermission>
    </MemoryRouter>
  );

const state = (overrides) => ({
  can: () => false,
  isSuperAdmin: false,
  isLoading: false,
  isError: false,
  errorStatus: undefined,
  refetch: vi.fn(),
  ...overrides,
});

describe("RequirePermission", () => {
  beforeEach(() => {
    vi.mocked(useCan).mockReset();
  });

  it("shows the retry screen, not 403, when the permission query fails with 429", () => {
    vi.mocked(useCan).mockReturnValue(
      state({ isError: true, errorStatus: 429 })
    );
    renderGuard();

    expect(screen.queryByText("FORBIDDEN")).not.toBeInTheDocument();
    expect(screen.queryByText("PROTECTED")).not.toBeInTheDocument();
    expect(screen.getByText("Could not verify your session.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("calls refetch from the retry screen", () => {
    const refetch = vi.fn();
    vi.mocked(useCan).mockReturnValue(
      state({ isError: true, errorStatus: 500, refetch })
    );
    renderGuard();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows the 403 page when loaded without the permission", () => {
    vi.mocked(useCan).mockReturnValue(state({ can: () => false }));
    renderGuard();

    expect(screen.getByText("FORBIDDEN")).toBeInTheDocument();
    expect(screen.queryByText("PROTECTED")).not.toBeInTheDocument();
  });

  it("renders children when loaded with the permission", () => {
    vi.mocked(useCan).mockReturnValue(state({ can: () => true }));
    renderGuard();

    expect(screen.getByText("PROTECTED")).toBeInTheDocument();
    expect(screen.queryByText("FORBIDDEN")).not.toBeInTheDocument();
  });
});
