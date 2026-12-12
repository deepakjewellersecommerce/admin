import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import WebSettingsForm from "./web-settings";
import { useGetConstants } from "@/lib/react-query/auth-query";

vi.mock("@/lib/react-query/auth-query", () => ({
  useGetConstants: vi.fn(),
  useUpdateConstants: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe("WebSettingsForm", () => {
  let errorSpy;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("renders inputs as controlled from the first render (no uncontrolled warning)", () => {
    vi.mocked(useGetConstants).mockReturnValue({ data: undefined, isLoading: false });
    render(<WebSettingsForm />);

    const messages = errorSpy.mock.calls.map((call) => String(call[0]));
    expect(messages.some((m) => m.includes("uncontrolled input"))).toBe(false);
  });
});
