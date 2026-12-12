import React from "react";
import { Outlet } from "react-router-dom";

import DashboardLayout from "../../../components/layouts/DashboardLayout";
import { FlowProvider } from "./FlowContext";

// Shell for the guided 5-step Career Intelligence flow.
// The flow's own stepper (rendered on each page) is the primary navigation, so
// this layout stays minimal: dashboard chrome + a subtle suite header.
const CareerFlowLayout = () => (
  <DashboardLayout>
    <FlowProvider>
      <Outlet />
    </FlowProvider>
  </DashboardLayout>
);

export default CareerFlowLayout;
