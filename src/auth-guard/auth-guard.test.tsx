// @ts-nocheck
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import AuthGuard from "./auth-guard";
import { useCan } from "@/hooks/use-can";

vi.mock("@/hooks/use-can", () => ({ useCan: vi.fn() }));

vi.mock("@/lib/utils/auth", () => ({ getAuthToken: vi.fn(() => "tok") }));

vi.mock("@/components/common/logo", () => ({ default: () => <div /> }));

const renderGuard = () =>
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route
          path="/dashboard"
          element={
            <AuthGuard>
              <div>PROTECTED</div>
            </AuthGuard>
          }
        />
        <Route path="/auth/login" element={<div>LOGIN PAGE</div>} />
      </Routes>
    </MemoryRouter>
  );

const errorState = (errorStatus, refetch = vi.fn()) => ({
  isLoading: false,
  isError: true,
  errorStatus,
  refetch,
});

describe("AuthGuard", () => {
  beforeEach(() => {
    vi.mocked(useCan).mockReset();
  });

  it("redirects to /auth/login on 401", () => {
    vi.mocked(useCan).mockReturnValue(errorState(401));
    renderGuard();

    expect(screen.getByText("LOGIN PAGE")).toBeInTheDocument();
    expect(screen.queryByText("PROTECTED")).not.toBeInTheDocument();
  });

  it("does not redirect on 429 and shows the retry screen", () => {
    vi.mocked(useCan).mockReturnValue(errorState(429));
    renderGuard();

    expect(screen.queryByText("LOGIN PAGE")).not.toBeInTheDocument();
    expect(screen.getByText("Could not verify your session.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("calls refetch when Retry is clicked", () => {
    const refetch = vi.fn();
    vi.mocked(useCan).mockReturnValue(errorState(500, refetch));
    renderGuard();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
