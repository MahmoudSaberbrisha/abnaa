import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner, toast } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import ExecutiveDashboard from "./pages/ExecutiveDashboard";
import Assets from "./pages/Assets";
import Categories from "./pages/Categories";
import Custody from "./pages/Custody";
import Locations from "./pages/Locations";
import Maintenance from "./pages/Maintenance";
import Reports from "./pages/Reports";
import AssetRegister from "./pages/fixed-assets/AssetRegister";
import AssetTracking from "./pages/fixed-assets/AssetTracking";
import AssetAccounting from "./pages/fixed-assets/AssetAccounting";
import DepreciationTablePage from "./pages/fixed-assets/accounting/DepreciationTablePage";
import DepreciationSchedulePage from "./pages/fixed-assets/accounting/DepreciationSchedulePage";
import JournalEntriesPage from "./pages/fixed-assets/accounting/JournalEntriesPage";
import BookValuePage from "./pages/fixed-assets/accounting/BookValuePage";
import ImpairmentTestPage from "./pages/fixed-assets/accounting/ImpairmentTestPage";
import DepreciationMethodsPage from "./pages/fixed-assets/accounting/DepreciationMethodsPage";
import ConsolidatedReportPage from "./pages/fixed-assets/accounting/ConsolidatedReportPage";
import AssetLifecycle from "./pages/fixed-assets/AssetLifecycle";
import AssetMaintenance from "./pages/fixed-assets/AssetMaintenance";
import AssetDisposal from "./pages/fixed-assets/AssetDisposal";
import AssetReports from "./pages/fixed-assets/AssetReports";
import FixedAssetsDashboard from "./pages/fixed-assets/FixedAssetsDashboard";
import FixedAssetsAnalytics from "./pages/fixed-assets/FixedAssetsAnalytics";
import AssetTaxonomy from "./pages/fixed-assets/AssetTaxonomy";
import AssetAcquisition from "./pages/fixed-assets/AssetAcquisition";
import AssetReceiving from "./pages/fixed-assets/AssetReceiving";
import AssetInventory from "./pages/fixed-assets/AssetInventory";
import AssetInsurance from "./pages/fixed-assets/AssetInsurance";
import CapExBudget from "./pages/fixed-assets/CapExBudget";
import DonorAssets from "./pages/fixed-assets/DonorAssets";
import RevaluationPage from "./pages/fixed-assets/accounting/RevaluationPage";
import AssetAuditTrail from "./pages/fixed-assets/AssetAuditTrail";

import AssetMovements from "./pages/fixed-assets/AssetMovements";
import AssetWarranties from "./pages/fixed-assets/AssetWarranties";
import VendorSettings from "./pages/fixed-assets/settings/VendorSettings";
import BranchSettings from "./pages/fixed-assets/settings/BranchSettings";
import LocationSettings from "./pages/fixed-assets/settings/LocationSettings";
import ClassificationSettings from "./pages/fixed-assets/settings/ClassificationSettings";
import PolicySettings from "./pages/fixed-assets/settings/PolicySettings";

import TemplateSettings from "./pages/fixed-assets/settings/TemplateSettings";

import UserRoleSettings from "./pages/fixed-assets/settings/UserRoleSettings";
// Facilities & Maintenance
import FacilitiesDashboard from "./pages/facilities/FacilitiesDashboard";
import FacilitiesRegister from "./pages/facilities/FacilitiesRegister";
import TicketsManagement from "./pages/facilities/TicketsManagement";
import WorkOrdersBoard from "./pages/facilities/WorkOrdersBoard";
import PreventiveMaintenance from "./pages/facilities/PreventiveMaintenance";
import CorrectiveMaintenance from "./pages/facilities/CorrectiveMaintenance";
import EmergencyMaintenance from "./pages/facilities/EmergencyMaintenance";
import VendorManagement from "./pages/facilities/VendorManagement";
import FacilitiesReports from "./pages/facilities/FacilitiesReports";
import AuditTrail from "./pages/facilities/AuditTrail";
import SafetyInspection from "./pages/facilities/SafetyInspection";
import CleaningManagement from "./pages/facilities/CleaningManagement";
import HospitalityManagement from "./pages/facilities/HospitalityManagement";
import HospitalityRequests from "./pages/services/HospitalityRequests";
import KeyCardManagement from "./pages/facilities/KeyCardManagement";
import IncidentReport from "./pages/facilities/IncidentReport";
import SecurityReports from "./pages/facilities/SecurityReports";
import ManagementForms from "./pages/facilities/ManagementForms";
import WorkflowSettings from "./pages/facilities/WorkflowSettings";
import EnergyManagement from "./pages/facilities/EnergyManagement";
import SatisfactionSurvey from "./pages/facilities/SatisfactionSurvey";
import PredictiveMaintenance from "./pages/facilities/PredictiveMaintenance";
import SupplyChainDashboard from "./pages/facilities/SupplyChainDashboard";
import EventFormsManagement from "./pages/facilities/EventFormsManagement";
import AfterHoursAccess from "./pages/facilities/AfterHoursAccess";
import EvacuationDrills from "./pages/facilities/EvacuationDrills";
import MEPSystems from "./pages/facilities/MEPSystems";
import LeaseManagement from "./pages/facilities/LeaseManagement";
import OrgStructure from "./pages/OrgStructure";
import TasksResponsibilities from "./pages/TasksResponsibilities";
import NotFound from "./pages/NotFound";
import PoliciesRegulations from "./pages/PoliciesRegulations";
import FieldDefinitions from "./pages/settings/FieldDefinitions";
import { WorkflowProvider } from "./contexts/WorkflowContext";
import { NotificationsProvider } from "./contexts/NotificationsContext";

// Auth Pages
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

// Procurement
import ProcurementDashboard from "./pages/procurement/ProcurementDashboard";
import Requisitions from "./pages/procurement/Requisitions";
import Approvals from "./pages/procurement/Approvals";
import PurchaseOrders from "./pages/procurement/PurchaseOrders";
import Contracts from "./pages/procurement/Contracts";
import Receiving from "./pages/procurement/Receiving";
import ProcurementReports from "./pages/procurement/ProcurementReports";
import VendorReturns from "./pages/procurement/VendorReturns";

// Inventory
import Warehouses from "./pages/inventory/Warehouses";
import Items from "./pages/inventory/Items";
import InventoryReceiving from "./pages/inventory/InventoryReceiving";
import Dispensing from "./pages/inventory/Dispensing";
import Stocktaking from "./pages/inventory/Stocktaking";
import InventoryReports from "./pages/inventory/InventoryReports";
import InventoryDashboard from "./pages/inventory/InventoryDashboard";

// Consumables
import ConsumablesDashboard from "./pages/consumables/ConsumablesDashboard";
import ConsumableDefinition from "./pages/consumables/ConsumableDefinition";
import ConsumableRequests from "./pages/consumables/ConsumableRequests";
import ConsumableReorder from "./pages/consumables/ConsumableReorder";
import ConsumableTracking from "./pages/consumables/ConsumableTracking";
import ConsumableReports from "./pages/consumables/ConsumableReports";

// IT
import ITSupportTickets from "./pages/it/ITSupportTickets";
import ITDashboard from "./pages/it/ITDashboard";
import ITOpenTickets from "./pages/it/ITOpenTickets";
import ITReports from "./pages/it/ITReports";
import ITEquipment from "./pages/it/ITEquipment";
import ITEquipmentRequests from "./pages/it/ITEquipmentRequests";
import ITEquipmentCustody from "./pages/it/ITEquipmentCustody";
import ITMaintenance from "./pages/it/ITMaintenance";
import ITMaintenancePlans from "./pages/it/ITMaintenancePlans";
import ITMaintenanceOperations from "./pages/it/ITMaintenanceOperations";
import ITInventory from "./pages/it/ITInventory";
import ITProjects from "./pages/it/ITProjects";
import ITDevRequests from "./pages/it/ITDevRequests";
import ITKnowledgeBase from "./pages/it/ITKnowledgeBase";
import ITChangeManagement from "./pages/it/ITChangeManagement";
import ITProjectReports from "./pages/it/ITProjectReports";
import ITProjectRFQ from "./pages/it/ITProjectRFQ";
import ITProjectHandover from "./pages/it/ITProjectHandover";
import ITProjectFollowup from "./pages/it/ITProjectFollowup";
import ITProjectConsulting from "./pages/it/ITProjectConsulting";
import ITProjectSpecs from "./pages/it/ITProjectSpecs";
import ITProjectProposalAnalysis from "./pages/it/ITProjectProposalAnalysis";
import ITProjectAward from "./pages/it/ITProjectAward";
import ITProjectTechReview from "./pages/it/ITProjectTechReview";
import ITProjectApproval from "./pages/it/ITProjectApproval";

// Custody Details
import CustodyDefinition from "./pages/custody/CustodyDefinition";
import CustodyHandover from "./pages/custody/CustodyHandover";
import CustodyReturn from "./pages/custody/CustodyReturn";
import CustodyIndividual from "./pages/custody/CustodyIndividual";
import CustodyAlerts from "./pages/custody/CustodyAlerts";
import CustodyReports from "./pages/custody/CustodyReports";
import CustodyManualInventory from "./pages/custody/CustodyManualInventory";
// Services
import RoomBookings from "./pages/services/RoomBookings";
import ServiceRequestsService from "./pages/services/ServiceRequestsService";
import MaterialRequests from "./pages/services/MaterialRequests";
import CorrespondenceRequests from "./pages/services/CorrespondenceRequests";
import ServiceRequestsDashboard from "./pages/services/ServiceRequestsDashboard";
import VisitorsLog from "./pages/services/VisitorsLog";
import ServiceBillsDashboard from "./pages/services/ServiceBillsDashboard";
import ServiceBillsList from "./pages/services/ServiceBillsList";
import ServicePaymentRequests from "./pages/services/ServicePaymentRequests";
import ServicePaidBills from "./pages/services/ServicePaidBills";
import ServiceSubscriptions from "./pages/services/ServiceSubscriptions";

// Visitor Management
import VisitorDashboard from "./pages/visitors/VisitorDashboard";
import VisitorRegister from "./pages/visitors/VisitorRegister";
import VisitorSchedule from "./pages/visitors/VisitorSchedule";
import VisitorTracking from "./pages/visitors/VisitorTracking";
import VisitorExecution from "./pages/visitors/VisitorExecution";
import VisitorClosure from "./pages/visitors/VisitorClosure";
import VisitorEvaluation from "./pages/visitors/VisitorEvaluation";
import VisitorReports from "./pages/visitors/VisitorReports";
import VisitorLog from "./pages/visitors/VisitorLog";
import PublicEvaluation from "./pages/visitors/PublicEvaluation";

// Events
import EventsDashboard from "./pages/events/EventsDashboard";
import EventRequests from "./pages/events/EventRequests";
import EventPlanning from "./pages/events/EventPlanning";
import EventBookings from "./pages/events/EventBookings";
import EventOperations from "./pages/events/EventOperations";
import EventCoordination from "./pages/events/EventCoordination";
import EventEvaluation from "./pages/events/EventEvaluation";
import EventProcurement from "./pages/events/EventProcurement";

// Field Inventory (Mobile PWA)
import FieldInventory from "./pages/FieldInventory";

// Fleet Management
import FleetDashboard from "./pages/fleet/FleetDashboard";
import VehicleReadiness from "./pages/fleet/VehicleReadiness";
import FuelAndMaintenance from "./pages/fleet/FuelAndMaintenance";
import TripLog from "./pages/fleet/TripLog";
import EmergencyCoordination from "./pages/fleet/EmergencyCoordination";
import VehicleData from "./pages/fleet/VehicleData";
import DriverData from "./pages/fleet/DriverData";
import VehicleMovementLog from "./pages/fleet/VehicleMovementLog";

import VehicleMaintenanceRequest from "./pages/fleet/VehicleMaintenanceRequest";
import MaintenanceFollowUp from "./pages/fleet/MaintenanceFollowUp";
import SparePartsInvoices from "./pages/fleet/SparePartsInvoices";
import PeriodicMaintenance from "./pages/fleet/PeriodicMaintenance";
import FleetSettings from "./pages/fleet/FleetSettings";
import TransportRequests from "./pages/fleet/TransportRequests";
import FuelDashboard from "./pages/fleet/FuelDashboard";
import FuelCards from "./pages/fleet/FuelCards";
import FuelFillings from "./pages/fleet/FuelFillings";
import FuelRecharges from "./pages/fleet/FuelRecharges";
import FuelAnalysis from "./pages/fleet/FuelAnalysis";
import FuelConsumptionTracking from "./pages/fleet/FuelConsumptionTracking";
import FuelReports from "./pages/fleet/FuelReports";
import FleetMaintenanceDashboard from "./pages/fleet/FleetMaintenanceDashboard";
import VehicleInspection from "./pages/fleet/VehicleInspection";
import MaintenanceWorkOrders from "./pages/fleet/MaintenanceWorkOrders";
import WorkOrderClosure from "./pages/fleet/WorkOrderClosure";
import MaintenanceHistory from "./pages/fleet/MaintenanceHistory";
import FleetMaintenanceReports from "./pages/fleet/FleetMaintenanceReports";
import AccidentManagement from "./pages/fleet/AccidentManagement";
import TrafficViolations from "./pages/fleet/TrafficViolations";
import VehicleInsuranceLicensing from "./pages/fleet/VehicleInsuranceLicensing";

// Academy Logistics
import AcademyLogistics from "./pages/academies/AcademyLogistics";
import AcademyVisitors from "./pages/academies/AcademyVisitors";
import AcademyTickets from "./pages/academies/AcademyTickets";
import AcademyReports from "./pages/academies/AcademyReports";

// Academy Transport
import TransportRoutes from "./pages/academies/transport/TransportRoutes";
import TransportStudents from "./pages/academies/transport/TransportStudents";
import TransportDailyTrips from "./pages/academies/transport/TransportDailyTrips";
import TransportAttendance from "./pages/academies/transport/TransportAttendance";
import TransportReview from "./pages/academies/transport/TransportReview";
import TransportInvoices from "./pages/academies/transport/TransportInvoices";
import TransportTickets from "./pages/academies/transport/TransportTickets";
import TransportReports from "./pages/academies/transport/TransportReports";

// Academy Meals
import MealNeedsRequests from "./pages/academies/meals/MealNeedsRequests";
import MealDeliveries from "./pages/academies/meals/MealDeliveries";
import MealQuality from "./pages/academies/meals/MealQuality";
import MealInvoices from "./pages/academies/meals/MealInvoices";
import MealTickets from "./pages/academies/meals/MealTickets";
import MealReports from "./pages/academies/meals/MealReports";
import MealDispensing from "./pages/academies/meals/MealDispensing";

// Academy Prizes
import PrizesInventory from "./pages/academies/prizes/PrizesInventory";
import PrizesReceiving from "./pages/academies/prizes/PrizesReceiving";
import PrizesDispensing from "./pages/academies/prizes/PrizesDispensing";
import PrizesAudit from "./pages/academies/prizes/PrizesAudit";
import PrizesReports from "./pages/academies/prizes/PrizesReports";

// Meetings
import MeetingMinutes from "./pages/meetings/MeetingMinutes";
import MeetingApproval from "./pages/approve/MeetingApproval";

const isTransientError = (msg: string) =>
  /failed to fetch|networkerror|load failed|abort|timeout|ECONNREFUSED|socket hang up/i.test(msg);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => {
  useEffect(() => {
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const msg = event.reason?.message || String(event.reason || "");
      if (isTransientError(msg)) {
        console.warn("[transient error ignored]", msg);
        event.preventDefault();
        return;
      }
      console.error("[unhandledrejection]", event.reason);
      toast.error("حدث خطأ غير متوقع وتم احتواؤه");
      event.preventDefault();
    };

    const onWindowError = (event: ErrorEvent) => {
      const msg = event.message || String(event.error || "");
      if (isTransientError(msg)) {
        console.warn("[transient error ignored]", msg);
        event.preventDefault();
        return;
      }
      console.error("[window.error]", event.error || event.message);
      toast.error("حدث خطأ أثناء التنفيذ");
    };

    window.addEventListener("unhandledrejection", onUnhandledRejection);
    window.addEventListener("error", onWindowError);

    return () => {
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      window.removeEventListener("error", onWindowError);
    };
  }, []);

  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
        <TooltipProvider>
          <NotificationsProvider>
          <WorkflowProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Auth Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              
              {/* لوحات التحكم — admin + manager */}
              <Route path="/" element={<ProtectedRoute><ExecutiveDashboard /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><ExecutiveDashboard /></ProtectedRoute>} />

              {/* صفحات تشغيلية — أي مستخدم مسجّل */}
              <Route path="/assets" element={<ProtectedRoute><Assets /></ProtectedRoute>} />
              <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
              <Route path="/custody" element={<ProtectedRoute><Custody /></ProtectedRoute>} />
              <Route path="/locations" element={<ProtectedRoute><Locations /></ProtectedRoute>} />
              <Route path="/maintenance" element={<ProtectedRoute><Maintenance /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><Reports /></ProtectedRoute>} />
              <Route path="/org-structure" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><OrgStructure /></ProtectedRoute>} />
              <Route path="/tasks-responsibilities" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><TasksResponsibilities /></ProtectedRoute>} />
              
              {/* إدارة الأصول الثابتة */}
              <Route path="/fixed-assets" element={<ProtectedRoute><FixedAssetsDashboard /></ProtectedRoute>} />
              <Route path="/fixed-assets/analytics" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FixedAssetsAnalytics /></ProtectedRoute>} />
              <Route path="/fixed-assets/register" element={<ProtectedRoute><AssetRegister /></ProtectedRoute>} />
              <Route path="/fixed-assets/taxonomy" element={<ProtectedRoute><ClassificationSettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/acquisition" element={<ProtectedRoute><AssetAcquisition /></ProtectedRoute>} />
              <Route path="/fixed-assets/receiving" element={<ProtectedRoute><AssetReceiving /></ProtectedRoute>} />
              <Route path="/fixed-assets/tracking" element={<ProtectedRoute><AssetTracking /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AssetAccounting /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/depreciation-table" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><DepreciationTablePage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/schedule" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><DepreciationSchedulePage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/journal" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><JournalEntriesPage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/book-value" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><BookValuePage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/impairment" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ImpairmentTestPage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/methods" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><DepreciationMethodsPage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/consolidated" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ConsolidatedReportPage /></ProtectedRoute>} />
              <Route path="/fixed-assets/accounting/revaluation" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><RevaluationPage /></ProtectedRoute>} />
              <Route path="/fixed-assets/audit-trail" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AssetAuditTrail /></ProtectedRoute>} />
              <Route path="/fixed-assets/lifecycle" element={<ProtectedRoute><AssetLifecycle /></ProtectedRoute>} />
              <Route path="/fixed-assets/inventory" element={<ProtectedRoute><AssetInventory /></ProtectedRoute>} />
              <Route path="/fixed-assets/movements" element={<ProtectedRoute><AssetMovements /></ProtectedRoute>} />
              <Route path="/fixed-assets/warranties" element={<ProtectedRoute><AssetWarranties /></ProtectedRoute>} />
              <Route path="/fixed-assets/maintenance" element={<ProtectedRoute><AssetMaintenance /></ProtectedRoute>} />
              <Route path="/fixed-assets/disposal" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AssetDisposal /></ProtectedRoute>} />
              <Route path="/fixed-assets/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AssetReports /></ProtectedRoute>} />
              <Route path="/fixed-assets/insurance" element={<ProtectedRoute><AssetInsurance /></ProtectedRoute>} />
              <Route path="/fixed-assets/capex-budget" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><CapExBudget /></ProtectedRoute>} />
              <Route path="/fixed-assets/donor-assets" element={<ProtectedRoute><DonorAssets /></ProtectedRoute>} />
              
              {/* إعدادات الأصول — admin فقط */}
              <Route path="/fixed-assets/settings/vendors" element={<ProtectedRoute requiredRoles={["admin"]}><VendorSettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/settings/branches" element={<ProtectedRoute requiredRoles={["admin"]}><BranchSettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/settings/locations" element={<ProtectedRoute requiredRoles={["admin"]}><LocationSettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/settings/classifications" element={<ProtectedRoute requiredRoles={["admin"]}><ClassificationSettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/settings/policies" element={<ProtectedRoute requiredRoles={["admin"]}><PolicySettings /></ProtectedRoute>} />
              <Route path="/fixed-assets/settings/templates" element={<ProtectedRoute requiredRoles={["admin"]}><TemplateSettings /></ProtectedRoute>} />
              
              {/* إعدادات النظام — admin فقط */}
              <Route path="/settings/users" element={<ProtectedRoute requiredRoles={["admin"]}><UserRoleSettings /></ProtectedRoute>} />
              <Route path="/settings/policies" element={<ProtectedRoute requiredRoles={["admin"]}><PoliciesRegulations /></ProtectedRoute>} />
              <Route path="/settings/definitions" element={<ProtectedRoute requiredRoles={["admin"]}><FieldDefinitions /></ProtectedRoute>} />

              {/* إدارة المرافق والصيانة */}
              <Route path="/facilities" element={<ProtectedRoute><FacilitiesDashboard /></ProtectedRoute>} />
              <Route path="/facilities/register" element={<ProtectedRoute><FacilitiesRegister /></ProtectedRoute>} />
              <Route path="/facilities/requests" element={<ProtectedRoute><TicketsManagement /></ProtectedRoute>} />
              <Route path="/facilities/tickets" element={<ProtectedRoute><TicketsManagement /></ProtectedRoute>} />
              <Route path="/facilities/scheduling" element={<ProtectedRoute><PreventiveMaintenance /></ProtectedRoute>} />
              <Route path="/facilities/contractors" element={<ProtectedRoute><VendorManagement /></ProtectedRoute>} />
              <Route path="/facilities/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FacilitiesReports /></ProtectedRoute>} />
              <Route path="/facilities/safety" element={<ProtectedRoute><SafetyInspection /></ProtectedRoute>} />
              <Route path="/facilities/cleaning" element={<ProtectedRoute><CleaningManagement /></ProtectedRoute>} />
              <Route path="/facilities/hospitality" element={<ProtectedRoute><HospitalityManagement /></ProtectedRoute>} />
              <Route path="/services/hospitality" element={<ProtectedRoute><HospitalityManagement /></ProtectedRoute>} />
              <Route path="/services/hospitality-requests" element={<ProtectedRoute><HospitalityRequests /></ProtectedRoute>} />
              <Route path="/services/room-bookings" element={<ProtectedRoute><RoomBookings /></ProtectedRoute>} />
              <Route path="/services/requests" element={<ProtectedRoute><ServiceRequestsDashboard /></ProtectedRoute>} />
              <Route path="/services/requests/dashboard" element={<ProtectedRoute><ServiceRequestsDashboard /></ProtectedRoute>} />
              <Route path="/services/requests/service" element={<ProtectedRoute><ServiceRequestsService /></ProtectedRoute>} />
              <Route path="/services/requests/materials" element={<ProtectedRoute><MaterialRequests /></ProtectedRoute>} />
              <Route path="/services/requests/correspondence" element={<ProtectedRoute><CorrespondenceRequests /></ProtectedRoute>} />
              <Route path="/services/visitors" element={<ProtectedRoute><VisitorLog /></ProtectedRoute>} />

              {/* إدارة الزوار */}
              <Route path="/visitors/dashboard" element={<ProtectedRoute><VisitorDashboard /></ProtectedRoute>} />
              <Route path="/visitors/register" element={<ProtectedRoute><VisitorRegister /></ProtectedRoute>} />
              <Route path="/visitors/schedule" element={<ProtectedRoute><VisitorSchedule /></ProtectedRoute>} />
              <Route path="/visitors/tracking" element={<ProtectedRoute><VisitorTracking /></ProtectedRoute>} />
              <Route path="/visitors/execution" element={<ProtectedRoute><VisitorExecution /></ProtectedRoute>} />
              <Route path="/visitors/closure" element={<ProtectedRoute><VisitorClosure /></ProtectedRoute>} />
              <Route path="/visitors/evaluation" element={<ProtectedRoute><VisitorEvaluation /></ProtectedRoute>} />
              <Route path="/visitors/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><VisitorReports /></ProtectedRoute>} />
              <Route path="/visitors/log" element={<ProtectedRoute><VisitorLog /></ProtectedRoute>} />
              <Route path="/evaluate/:visitId" element={<PublicEvaluation />} />

              {/* صيانة المرافق */}
              <Route path="/maintenance/preventive" element={<ProtectedRoute><PreventiveMaintenance /></ProtectedRoute>} />
              <Route path="/maintenance/corrective" element={<ProtectedRoute><CorrectiveMaintenance /></ProtectedRoute>} />
              <Route path="/maintenance/predictive" element={<ProtectedRoute><PredictiveMaintenance /></ProtectedRoute>} />
              <Route path="/maintenance/work-orders" element={<ProtectedRoute><WorkOrdersBoard /></ProtectedRoute>} />
              <Route path="/maintenance/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FacilitiesReports /></ProtectedRoute>} />
              <Route path="/maintenance/emergency" element={<ProtectedRoute><EmergencyMaintenance /></ProtectedRoute>} />
              <Route path="/audit-trail" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AuditTrail /></ProtectedRoute>} />
              <Route path="/facilities/keys" element={<ProtectedRoute><KeyCardManagement /></ProtectedRoute>} />
              <Route path="/facilities/incidents" element={<ProtectedRoute><IncidentReport /></ProtectedRoute>} />
              <Route path="/facilities/security-reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><SecurityReports /></ProtectedRoute>} />
              <Route path="/facilities/forms" element={<ProtectedRoute><ManagementForms /></ProtectedRoute>} />
              <Route path="/facilities/workflows" element={<ProtectedRoute requiredRoles={["admin"]}><WorkflowSettings /></ProtectedRoute>} />
              <Route path="/facilities/energy" element={<ProtectedRoute><EnergyManagement /></ProtectedRoute>} />
              <Route path="/facilities/satisfaction" element={<ProtectedRoute><SatisfactionSurvey /></ProtectedRoute>} />
              <Route path="/facilities/supply-chain" element={<ProtectedRoute><SupplyChainDashboard /></ProtectedRoute>} />
              <Route path="/facilities/events" element={<ProtectedRoute><EventFormsManagement /></ProtectedRoute>} />
              <Route path="/facilities/after-hours-access" element={<ProtectedRoute><AfterHoursAccess /></ProtectedRoute>} />
              <Route path="/facilities/evacuation-drills" element={<ProtectedRoute><EvacuationDrills /></ProtectedRoute>} />
              <Route path="/facilities/mep-systems" element={<ProtectedRoute><MEPSystems /></ProtectedRoute>} />
              <Route path="/facilities/leases" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><LeaseManagement /></ProtectedRoute>} />

              {/* إدارة الفعاليات */}
              <Route path="/events" element={<ProtectedRoute><EventsDashboard /></ProtectedRoute>} />
              <Route path="/events/dashboard" element={<ProtectedRoute><EventsDashboard /></ProtectedRoute>} />
              <Route path="/events/requests" element={<ProtectedRoute><EventRequests /></ProtectedRoute>} />
              <Route path="/events/planning" element={<ProtectedRoute><EventPlanning /></ProtectedRoute>} />
              <Route path="/events/bookings" element={<ProtectedRoute><EventBookings /></ProtectedRoute>} />
              <Route path="/events/operations" element={<ProtectedRoute><EventOperations /></ProtectedRoute>} />
              <Route path="/events/coordination" element={<ProtectedRoute><EventCoordination /></ProtectedRoute>} />
              <Route path="/events/evaluation" element={<ProtectedRoute><EventEvaluation /></ProtectedRoute>} />
              <Route path="/events/procurement" element={<ProtectedRoute><EventProcurement /></ProtectedRoute>} />

              {/* فواتير الخدمات */}
              <Route path="/services/bills" element={<ProtectedRoute><ServiceBillsDashboard /></ProtectedRoute>} />
              <Route path="/services/bills/subscriptions" element={<ProtectedRoute><ServiceSubscriptions /></ProtectedRoute>} />
              <Route path="/services/bills/list" element={<ProtectedRoute><ServiceBillsList /></ProtectedRoute>} />
              <Route path="/services/bills/payments" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ServicePaymentRequests /></ProtectedRoute>} />
              <Route path="/services/bills/paid" element={<ProtectedRoute><ServicePaidBills /></ProtectedRoute>} />

              {/* إدارة التقنية والدعم الفني */}
              <Route path="/it/dashboard" element={<ProtectedRoute><ITDashboard /></ProtectedRoute>} />
              <Route path="/it/tickets" element={<ProtectedRoute><ITSupportTickets /></ProtectedRoute>} />
              <Route path="/it/tickets/open" element={<ProtectedRoute><ITOpenTickets /></ProtectedRoute>} />
              <Route path="/it/tickets/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ITReports /></ProtectedRoute>} />
              <Route path="/it/equipment" element={<ProtectedRoute><ITEquipment /></ProtectedRoute>} />
              <Route path="/it/equipment/requests" element={<ProtectedRoute><ITEquipmentRequests /></ProtectedRoute>} />
              <Route path="/it/equipment/custody" element={<ProtectedRoute><ITEquipmentCustody /></ProtectedRoute>} />
              <Route path="/it/equipment/maintenance" element={<ProtectedRoute><ITMaintenance /></ProtectedRoute>} />
              <Route path="/it/equipment/maintenance/plans" element={<ProtectedRoute><ITMaintenancePlans /></ProtectedRoute>} />
              <Route path="/it/equipment/maintenance/operations" element={<ProtectedRoute><ITMaintenanceOperations /></ProtectedRoute>} />
              <Route path="/it/equipment/inventory" element={<ProtectedRoute><ITInventory /></ProtectedRoute>} />
              <Route path="/it/projects" element={<ProtectedRoute><ITProjects /></ProtectedRoute>} />
              <Route path="/it/projects/tech-review" element={<ProtectedRoute><ITProjectTechReview /></ProtectedRoute>} />
              <Route path="/it/projects/approval" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ITProjectApproval /></ProtectedRoute>} />
              <Route path="/it/projects/dev-requests" element={<ProtectedRoute><ITDevRequests /></ProtectedRoute>} />
              <Route path="/it/projects/consulting" element={<ProtectedRoute><ITProjectConsulting /></ProtectedRoute>} />
              <Route path="/it/projects/specs" element={<ProtectedRoute><ITProjectSpecs /></ProtectedRoute>} />
              <Route path="/it/projects/rfq" element={<ProtectedRoute><ITProjectRFQ /></ProtectedRoute>} />
              <Route path="/it/projects/proposal-analysis" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ITProjectProposalAnalysis /></ProtectedRoute>} />
              <Route path="/it/projects/award" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ITProjectAward /></ProtectedRoute>} />
              <Route path="/it/projects/followup" element={<ProtectedRoute><ITProjectFollowup /></ProtectedRoute>} />
              <Route path="/it/projects/handover" element={<ProtectedRoute><ITProjectHandover /></ProtectedRoute>} />
              <Route path="/it/projects/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ITProjectReports /></ProtectedRoute>} />
              <Route path="/it/knowledge-base" element={<ProtectedRoute><ITKnowledgeBase /></ProtectedRoute>} />
              <Route path="/it/change-management" element={<ProtectedRoute><ITChangeManagement /></ProtectedRoute>} />

              {/* إدارة المشتريات */}
              <Route path="/procurement" element={<ProtectedRoute><ProcurementDashboard /></ProtectedRoute>} />
              <Route path="/procurement/dashboard" element={<ProtectedRoute><ProcurementDashboard /></ProtectedRoute>} />
              <Route path="/procurement/requisitions" element={<ProtectedRoute><Requisitions /></ProtectedRoute>} />
              <Route path="/procurement/approvals" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><Approvals /></ProtectedRoute>} />
              <Route path="/procurement/orders" element={<ProtectedRoute><PurchaseOrders /></ProtectedRoute>} />
              <Route path="/procurement/contracts" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><Contracts /></ProtectedRoute>} />
              <Route path="/procurement/receiving" element={<ProtectedRoute><Receiving /></ProtectedRoute>} />
              <Route path="/procurement/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ProcurementReports /></ProtectedRoute>} />
              <Route path="/procurement/returns" element={<ProtectedRoute><VendorReturns /></ProtectedRoute>} />

              {/* إدارة المخزون */}
              <Route path="/inventory/dashboard" element={<ProtectedRoute><InventoryDashboard /></ProtectedRoute>} />
              <Route path="/inventory/warehouses" element={<ProtectedRoute><Warehouses /></ProtectedRoute>} />
              <Route path="/inventory/items" element={<ProtectedRoute><Items /></ProtectedRoute>} />
              <Route path="/inventory/receiving" element={<ProtectedRoute><InventoryReceiving /></ProtectedRoute>} />
              <Route path="/inventory/dispensing" element={<ProtectedRoute><Dispensing /></ProtectedRoute>} />
              <Route path="/inventory/stocktaking" element={<ProtectedRoute><Stocktaking /></ProtectedRoute>} />
              <Route path="/inventory/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><InventoryReports /></ProtectedRoute>} />

              {/* إدارة المستهلكات */}
              <Route path="/consumables/dashboard" element={<ProtectedRoute><ConsumablesDashboard /></ProtectedRoute>} />
              <Route path="/consumables/definition" element={<ProtectedRoute><ConsumableDefinition /></ProtectedRoute>} />
              <Route path="/consumables/requests" element={<ProtectedRoute><ConsumableRequests /></ProtectedRoute>} />
              <Route path="/consumables/reorder" element={<ProtectedRoute><ConsumableReorder /></ProtectedRoute>} />
              <Route path="/consumables/tracking" element={<ProtectedRoute><ConsumableTracking /></ProtectedRoute>} />
              <Route path="/consumables/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><ConsumableReports /></ProtectedRoute>} />

              {/* إدارة العُهد */}
              <Route path="/custody/dashboard" element={<ProtectedRoute><Custody /></ProtectedRoute>} />
              <Route path="/custody/definition" element={<ProtectedRoute><CustodyDefinition /></ProtectedRoute>} />
              <Route path="/custody/handover" element={<ProtectedRoute><CustodyHandover /></ProtectedRoute>} />
              <Route path="/custody/return" element={<ProtectedRoute><CustodyReturn /></ProtectedRoute>} />
              <Route path="/custody/individual" element={<ProtectedRoute><CustodyIndividual /></ProtectedRoute>} />
              <Route path="/custody/alerts" element={<ProtectedRoute><CustodyAlerts /></ProtectedRoute>} />
              <Route path="/custody/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><CustodyReports /></ProtectedRoute>} />
              <Route path="/custody/manual-inventory" element={<ProtectedRoute><CustodyManualInventory /></ProtectedRoute>} />

              {/* محاضر الاجتماعات */}
              <Route path="/meetings" element={<ProtectedRoute><MeetingMinutes /></ProtectedRoute>} />
              <Route path="/approve/:token" element={<MeetingApproval />} />

              {/* إدارة الأسطول */}
              <Route path="/fleet" element={<ProtectedRoute><FleetDashboard /></ProtectedRoute>} />
              <Route path="/fleet/readiness" element={<ProtectedRoute><VehicleReadiness /></ProtectedRoute>} />
              <Route path="/fleet/fuel-maintenance" element={<ProtectedRoute><FuelAndMaintenance /></ProtectedRoute>} />
              <Route path="/fleet/trips" element={<ProtectedRoute><TripLog /></ProtectedRoute>} />
              <Route path="/fleet/emergency" element={<ProtectedRoute><EmergencyCoordination /></ProtectedRoute>} />
              <Route path="/fleet/vehicles" element={<ProtectedRoute><VehicleData /></ProtectedRoute>} />
              <Route path="/fleet/drivers" element={<ProtectedRoute><DriverData /></ProtectedRoute>} />
              <Route path="/fleet/transport-requests" element={<ProtectedRoute><TransportRequests /></ProtectedRoute>} />
              <Route path="/fleet/movements" element={<ProtectedRoute><VehicleMovementLog /></ProtectedRoute>} />
              <Route path="/fleet/maintenance-request" element={<ProtectedRoute><VehicleMaintenanceRequest /></ProtectedRoute>} />
              <Route path="/fleet/maintenance-followup" element={<ProtectedRoute><MaintenanceFollowUp /></ProtectedRoute>} />
              <Route path="/fleet/spare-parts" element={<ProtectedRoute><SparePartsInvoices /></ProtectedRoute>} />
              <Route path="/fleet/periodic-maintenance" element={<ProtectedRoute><PeriodicMaintenance /></ProtectedRoute>} />
              <Route path="/fleet/settings" element={<ProtectedRoute requiredRoles={["admin"]}><FleetSettings /></ProtectedRoute>} />
              <Route path="/fleet/fuel" element={<ProtectedRoute><FuelDashboard /></ProtectedRoute>} />
              <Route path="/fleet/fuel/cards" element={<ProtectedRoute><FuelCards /></ProtectedRoute>} />
              <Route path="/fleet/fuel/fillings" element={<ProtectedRoute><FuelFillings /></ProtectedRoute>} />
              <Route path="/fleet/fuel/recharges" element={<ProtectedRoute><FuelRecharges /></ProtectedRoute>} />
              <Route path="/fleet/fuel/consumption" element={<ProtectedRoute><FuelConsumptionTracking /></ProtectedRoute>} />
              <Route path="/fleet/fuel/analysis" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FuelAnalysis /></ProtectedRoute>} />
              <Route path="/fleet/fuel/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FuelReports /></ProtectedRoute>} />
              <Route path="/fleet/maintenance" element={<ProtectedRoute><FleetMaintenanceDashboard /></ProtectedRoute>} />
              <Route path="/fleet/maintenance/inspection" element={<ProtectedRoute><VehicleInspection /></ProtectedRoute>} />
              <Route path="/fleet/maintenance/work-orders" element={<ProtectedRoute><MaintenanceWorkOrders /></ProtectedRoute>} />
              <Route path="/fleet/maintenance/closure" element={<ProtectedRoute><WorkOrderClosure /></ProtectedRoute>} />
              <Route path="/fleet/maintenance/history" element={<ProtectedRoute><MaintenanceHistory /></ProtectedRoute>} />
              <Route path="/fleet/maintenance/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><FleetMaintenanceReports /></ProtectedRoute>} />
              <Route path="/fleet/accidents" element={<ProtectedRoute><AccidentManagement /></ProtectedRoute>} />
              <Route path="/fleet/violations" element={<ProtectedRoute><TrafficViolations /></ProtectedRoute>} />
              <Route path="/fleet/insurance-licensing" element={<ProtectedRoute><VehicleInsuranceLicensing /></ProtectedRoute>} />

              {/* لوجستيات الأكاديميات */}
              <Route path="/academies/logistics" element={<ProtectedRoute><AcademyLogistics /></ProtectedRoute>} />
              <Route path="/academies/visitors" element={<ProtectedRoute><AcademyVisitors /></ProtectedRoute>} />
              <Route path="/academies/tickets" element={<ProtectedRoute><AcademyTickets /></ProtectedRoute>} />
              <Route path="/academies/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><AcademyReports /></ProtectedRoute>} />

              {/* إدارة النقل */}
              <Route path="/academies/transport/routes" element={<ProtectedRoute><TransportRoutes /></ProtectedRoute>} />
              <Route path="/academies/transport/students" element={<ProtectedRoute><TransportStudents /></ProtectedRoute>} />
              <Route path="/academies/transport/daily-trips" element={<ProtectedRoute><TransportDailyTrips /></ProtectedRoute>} />
              <Route path="/academies/transport/attendance" element={<ProtectedRoute><TransportAttendance /></ProtectedRoute>} />
              <Route path="/academies/transport/review" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><TransportReview /></ProtectedRoute>} />
              <Route path="/academies/transport/invoices" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><TransportInvoices /></ProtectedRoute>} />
              <Route path="/academies/transport/tickets" element={<ProtectedRoute><TransportTickets /></ProtectedRoute>} />
              <Route path="/academies/transport/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><TransportReports /></ProtectedRoute>} />

              {/* إدارة الوجبات */}
              <Route path="/academies/meals/needs" element={<ProtectedRoute><MealNeedsRequests /></ProtectedRoute>} />
              <Route path="/academies/meals/deliveries" element={<ProtectedRoute><MealDeliveries /></ProtectedRoute>} />
              <Route path="/academies/meals/quality" element={<ProtectedRoute><MealQuality /></ProtectedRoute>} />
              <Route path="/academies/meals/dispensing" element={<ProtectedRoute><MealDispensing /></ProtectedRoute>} />
              <Route path="/academies/meals/invoices" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><MealInvoices /></ProtectedRoute>} />
              <Route path="/academies/meals/tickets" element={<ProtectedRoute><MealTickets /></ProtectedRoute>} />
              <Route path="/academies/meals/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><MealReports /></ProtectedRoute>} />

              {/* إدارة الجوائز والهدايا */}
              <Route path="/academies/prizes/inventory" element={<ProtectedRoute><PrizesInventory /></ProtectedRoute>} />
              <Route path="/academies/prizes/receiving" element={<ProtectedRoute><PrizesReceiving /></ProtectedRoute>} />
              <Route path="/academies/prizes/dispensing" element={<ProtectedRoute><PrizesDispensing /></ProtectedRoute>} />
              <Route path="/academies/prizes/audit" element={<ProtectedRoute><PrizesAudit /></ProtectedRoute>} />
              <Route path="/academies/prizes/reports" element={<ProtectedRoute requiredRoles={["admin", "manager"]}><PrizesReports /></ProtectedRoute>} />

              {/* تطبيق الجرد الميداني (PWA) */}
              <Route path="/field-inventory" element={<ProtectedRoute><FieldInventory /></ProtectedRoute>} />

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </WorkflowProvider>
          </NotificationsProvider>
        </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  )
};

export default App;
