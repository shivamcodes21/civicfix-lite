# CivicFix Lite – 3-Minute Presentation Demo Guide

Follow this 14-step live demonstration script during your capstone presentation:

1. **Open CivicFix Lite**: Navigate to `http://localhost:5173` (local) or `http://localhost:3000` (Docker). Point out the split-screen CivicFix login design and toggle Dark/Light theme.
2. **Sign In as Citizen**: Click **Citizen** (`ananya.kulkarni@civicfix.in`) in *Quick Demo Credentials* and click **Sign In to CivicFix**.
3. **Submit a Municipal Complaint**: In the **Citizen Portal**, enter a title (e.g., *"Deep pothole near Kothrud depot"*), select category **Road/Pothole**, and enter a description.
4. **Upload Photograph**: Click **Upload Photo** (or **Take Photo (Camera)**), verify the image preview, and test **Remove/Replace** if needed.
5. **Pin Map Location**: Click on the interactive Pune OpenStreetMap (or click **Use Current Location**) and observe latitude/longitude updating automatically.
6. **Submit & Show ID**: Click **Submit Complaint** and highlight the generated tracking ID (e.g., `CF-017`) and **Pending** badge in *My Complaints*.
7. **Switch to Administrator**: Click the sign-out icon in the sidebar bottom card, then use **Administrator** (`admin@civicfix.in`) quick-fill to sign in.
8. **Open Complaint Management**: Navigate to **Complaint Management** (or **Interactive Map**) in the left sidebar.
9. **Inspect Photo & Location**: Locate `CF-017` on the map (Red marker) or table and click **Manage** / **View Complaint Details** to display the uploaded photo and exact Pune coordinates.
10. **Update to In Progress**: Select **In Progress**, add remarks (e.g., *"Road crew dispatched for inspection."*), and click **Save Status Update**.
11. **Update to Resolved**: Select **Resolved**, add closure remarks (e.g., *"Pothole repaired with hot-mix asphalt."*), and click **Save Status Update**.
12. **Switch Back to Citizen**: Sign out and sign back in as `ananya.kulkarni@civicfix.in`.
13. **Show Notification & Updated Status**: Point out the unread badge on the header **Notification Bell**, open **Notifications**, click the alert to open `CF-017`, and show the complete **Status Update History** (`Pending → In Progress → Resolved`) and administrative remarks.
14. **Show Updated Admin Analytics**: Log back in as Administrator and open **Dashboard & Analytics** to verify live KPI counts, resolution percentage, category distribution, and monthly trends updated from SQLite.
