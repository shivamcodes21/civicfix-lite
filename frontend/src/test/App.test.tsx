import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "../context/ThemeContext";
import { LoginPage } from "../pages/LoginPage";
import { CitizenPortalPage } from "../modules/CitizenPortalPage";
import { ComplaintTrackingPage } from "../modules/ComplaintTrackingPage";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { StatusBadge } from "../components/StatusBadges";
import { api } from "../services/api";

vi.mock("../services/api", () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: { items: [], unread_count: 0 } }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
  },
  resolveMediaUrl: (u?: string | null) => u || "",
}));

const mockAuthState = {
  user: null as any,
  token: null as string | null,
  loading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock("../context/AuthContext", () => ({
  useAuth: () => mockAuthState,
  AuthProvider: ({ children }: any) => <>{children}</>,
}));

vi.mock("../context/NotificationContext", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 2,
    refreshNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllRead: vi.fn(),
  }),
  NotificationProvider: ({ children }: any) => <>{children}</>,
}));

vi.mock("../components/LeafletMapPicker", () => ({
  LocationPickerMap: () => <div data-testid="mock-leaflet-picker" />,
  CityComplaintsMap: () => <div data-testid="mock-leaflet-city" />,
}));

describe("CivicFix Lite Frontend UI & Module Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    mockAuthState.user = null;
    mockAuthState.login.mockReset();
    vi.mocked(api.get).mockResolvedValue({ data: { items: [], unread_count: 0 } });
  });

  it("renders login form, registration toggle, and demo quick-fill buttons", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText(/Sign In to CivicFix/i)).toBeInTheDocument();
    expect(screen.getByText(/Quick Demo Credentials/i)).toBeInTheDocument();

    const adminDemoBtn = screen.getByText(/admin@civicfix.in/i).closest("button")!;
    fireEvent.click(adminDemoBtn);

    const emailInput = screen.getByPlaceholderText("you@civicfix.in") as HTMLInputElement;
    expect(emailInput.value).toBe("admin@civicfix.in");

    fireEvent.click(screen.getByRole("button", { name: /Citizen Register/i }));
    expect(screen.getByRole("button", { name: /Create Citizen Account/i })).toBeInTheDocument();
  });

  it("validates complaint form fields before submission", async () => {
    mockAuthState.user = {
      id: 2,
      name: "Ananya Kulkarni",
      email: "ananya.kulkarni@civicfix.in",
      role: "citizen",
    };

    render(
      <ThemeProvider>
        <MemoryRouter>
          <CitizenPortalPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    const submitBtn = screen.getByRole("button", { name: /Submit Complaint/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Complaint title must be at least 4 characters/i)).toBeInTheDocument();
    });
  });

  it("renders uploaded image preview and allows removing photo", async () => {
    mockAuthState.user = {
      id: 2,
      name: "Ananya Kulkarni",
      email: "ananya.kulkarni@civicfix.in",
      role: "citizen",
    };

    class MockFileReader {
      result = "data:image/png;base64,ZmFrZQ==";
      onload: (() => void) | null = null;
      readAsDataURL() {
        this.onload?.();
      }
    }
    vi.stubGlobal("FileReader", MockFileReader);

    render(
      <ThemeProvider>
        <MemoryRouter>
          <CitizenPortalPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    const fileInput = screen.getByTestId("photo-file-input") as HTMLInputElement;
    const file = new File(["hello"], "pothole.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByAltText("Complaint preview")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Remove Photo/i }));
    expect(screen.queryByAltText("Complaint preview")).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("shows role-based sidebar navigation and persists theme toggle", () => {
    mockAuthState.user = {
      id: 1,
      name: "Vikram Deshmukh",
      email: "admin@civicfix.in",
      role: "admin",
    };

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/analytics"]}>
          <DashboardLayout />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole("link", { name: /Dashboard & Analytics/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Complaint Management/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Interactive Map/i })).toBeInTheDocument();

    const themeBtn = screen.getByRole("button", { name: /Toggle theme/i });
    fireEvent.click(themeBtn);
    expect(localStorage.getItem("civicfix_theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("hides admin navigation links from citizens and displays complaint status badges", async () => {
    mockAuthState.user = {
      id: 2,
      name: "Ananya Kulkarni",
      email: "ananya.kulkarni@civicfix.in",
      role: "citizen",
    };

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/citizen-portal"]}>
          <DashboardLayout />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole("link", { name: /Citizen Portal/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Track Complaints/i })).toBeInTheDocument();
    expect(screen.queryByText("Complaint Management")).not.toBeInTheDocument();
    expect(screen.queryByText("Dashboard & Analytics")).not.toBeInTheDocument();

    render(
      <div>
        <StatusBadge status="Pending" />
        <StatusBadge status="In Progress" />
        <StatusBadge status="Resolved" />
        <StatusBadge status="Rejected" />
      </div>
    );

    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Resolved")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
  });

  it("displays tracked complaints and admin remarks in ComplaintTrackingPage", async () => {
    mockAuthState.user = {
      id: 2,
      name: "Ananya Kulkarni",
      email: "ananya.kulkarni@civicfix.in",
      role: "citizen",
    };

    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 1,
            complaint_number: "CF-001",
            user_id: 2,
            title: "Deep pothole on FC Road",
            description: "Large pothole near college gate.",
            category: "Road/Pothole",
            latitude: 18.5226,
            longitude: 73.8412,
            location_name: "FC Road, Deccan, Pune",
            status: "In Progress",
            latest_remarks: "Asphalt crew dispatched.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      },
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <ComplaintTrackingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("CF-001")).toBeInTheDocument();
      expect(screen.getAllByText("In Progress").length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText(/Asphalt crew dispatched/i)).toBeInTheDocument();
    });
  });
});
