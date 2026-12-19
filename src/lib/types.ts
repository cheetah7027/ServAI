export type UserRole = "founder" | "manager" | "head_barista" | "floor_barista";

export type OutletId = "indiranagar" | "koramangala" | "hsr_layout";

export type StorageZone =
  | "Walk-in Chiller"
  | "Dry Store"
  | "Espresso Bar"
  | "Bakery Display";

export type OrderChannel = "dine_in" | "takeaway" | "swiggy" | "zomato";

export interface Organization {
  id: string;
  name: string;
  city: string;
}

export interface Outlet {
  id: OutletId;
  name: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  geofenceRadiusM: number;
  posProvider: string;
  posExternalId: string;
  todaySales: number;
  targetSales: number;
  foodCostPct: number;
  laborCostPct: number;
}

export interface DemoUser {
  id: string;
  fullName: string;
  firstName: string;
  role: UserRole;
  roleLabel: string;
  defaultOutletId: OutletId;
  phone: string;
  hourlyRate: number;
  monthlySalary: number;
  avatarInitials: string;
  daysWorked?: number;
  overtimeHours?: number;
  advancesTaken?: number;
}

export interface Vendor {
  id: string;
  name: string;
  contactName: string;
  whatsappPhone: string;
  gstin: string;
  leadTimeHours: number;
  connected?: boolean;
  catalogSummary?: string[];
}

export type PurchaseOrderStatus =
  | "draft"
  | "sent_whatsapp"
  | "vendor_confirmed"
  | "delivered";

export interface PurchaseOrderItem {
  ingredientId: string;
  name: string;
  qty: number;
  unit: string;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  outletId: OutletId;
  vendorId: string;
  vendorName: string;
  vendorPhone: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  totalAmount: number;
  deliveryEta?: string;
  sentAt?: string;
  confirmedAt?: string;
  deliveredAt?: string;
  whatsappPreview?: string;
}

export interface Ingredient {
  id: string;
  sku: string;
  name: string;
  category: "Dairy" | "Alternative Milk" | "Coffee" | "Syrups" | "Bakery" | "Kitchen";
  baseUnit: "ml" | "g" | "pc";
  packLabel: string; // e.g. "1L Pack", "1L Carton", "1kg Bag"
  defaultPackSize: number; // in base units (e.g. 1000 ml)
  defaultPackUnit: "L" | "pack" | "kg" | "bottle" | "pc" | "portion" | "slice";
  currentPackCost: number; // ₹ per default pack
  previousPackCost: number;
  parLevel: number; // in packs per outlet
  preferredVendorId: string;
  aliases: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  quantityInBaseUnit: number;
}

export interface Recipe {
  id: string;
  posItemId: string;
  name: string;
  category: "Cold Espresso" | "Hot Espresso" | "Food";
  sellingPrice: number;
  targetMarginPct: number;
  overheadCost: number; // cup, lid, ice, garnish, prep yield
  ingredients: RecipeIngredient[];
}

export interface InventoryBalance {
  outletId: OutletId;
  ingredientId: string;
  storageZone: StorageZone;
  onHandQty: number; // in default packs
  theoreticalQty: number; // expected from POS depletion
  lastCountedAt: string;
}

export interface ParsedCountItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  qty: number;
  unitLabel: string;
  isWaste: boolean;
  wasteReason?: string;
  confidence: number;
  needsUnitConfirmation?: boolean;
  rawFragment: string;
}

export interface WasteLog {
  id: string;
  outletId: OutletId;
  ingredientId: string;
  ingredientName: string;
  userId: string;
  userName: string;
  qty: number;
  unitLabel: string;
  reason: string;
  costImpact: number;
  createdAt: string;
}

export interface InvoiceLineItem {
  id: string;
  ingredientId: string;
  name: string;
  billedQty: number;
  billedPackSize: number;
  billedPackUnit: string;
  expectedPackSize: number;
  expectedPackUnit: string;
  billedUnitPrice: number;
  expectedUnitPrice: number;
  confidence: number; // 0-100
  flagged: boolean;
  flagReason?: string;
  varianceAmount: number;
  glCode: string;
}

export interface InvoiceRecord {
  id: string;
  outletId: OutletId;
  vendorId: string;
  vendorName: string;
  vendorUpiId: string;
  invoiceNo: string;
  billedDate: string;
  billedTotal: number;
  expectedTotal: number;
  gstRatePct: 5 | 18;
  outletSplit: string;
  status:
    | "pending_audit"
    | "flagged_hold"
    | "catalog_updated"
    | "verified"
    | "paid";
  extractedItems: InvoiceLineItem[];
  holdAmount: number;
  netPaidAmount?: number;
  utrRef?: string;
  paidAt?: string;
  notes?: string;
}

export type ActionCardType =
  | "whatsapp_po"
  | "inter_outlet_transfer"
  | "invoice_variance";

export interface ActionCardPayload {
  poId?: string;
  vendorName?: string;
  vendorPhone?: string;
  outletId?: OutletId;
  items?: { name: string; qty: number; unit: string; unitPrice: number }[];
  totalAmount?: number;
  fromOutletId?: OutletId;
  toOutletId?: OutletId;
  ingredientId?: string;
  ingredientName?: string;
  transferQty?: number;
  transferUnit?: string;
  pickupDeadline?: string;
  invoiceId?: string;
  invoiceNo?: string;
  holdAmount?: number;
  impactSummary?: string;
}

export interface OpsMessage {
  id: string;
  senderName: string;
  senderRole: string;
  isAi: boolean;
  content: string;
  timestamp: string;
  actionCardType?: ActionCardType;
  actionCardPayload?: ActionCardPayload;
  actionStatus?: "pending" | "approved" | "rejected" | "edited";
  resolutionNote?: string;
}

export interface PrepTask {
  id: string;
  outletId: OutletId;
  station: string;
  title: string;
  qtyTarget: string;
  completed: boolean;
  dynamicKey?: "toasties" | "hot_milk_base" | "cold_brew";
}

export interface ShiftEntry {
  id: string;
  outletId: OutletId;
  userId: string;
  userName: string;
  roleTitle: string;
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  shiftLabel: string; // e.g. "7a–3p", "11a–7p", "OFF"
  hours: number;
  station: string;
  isPeakSuggested?: boolean;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  outletId: OutletId;
  status: "punched_in" | "scheduled" | "completed" | "flagged_gps";
  punchInAt?: string;
  distanceM: number;
  gpsOverride: boolean;
  gpsOverrideNote?: string;
  gpsDecision?: "pending" | "approved" | "flagged";
  selfieVerified: boolean;
  station: string;
}

export interface ShiftSwapRequest {
  id: string;
  outletId: OutletId;
  requesterId: string;
  requesterName: string;
  targetName: string;
  shiftDate: string;
  shiftWindow: string;
  overtimeSafe: boolean;
  status: "pending" | "approved" | "rejected";
}

export interface SalaryAdvanceRequest {
  id: string;
  outletId: OutletId;
  userId: string;
  userName: string;
  amount: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface PosSaleEvent {
  id: string;
  outletId: OutletId;
  recipeId: string;
  itemName: string;
  qty: number;
  channel: OrderChannel;
  revenue: number;
  soldAt: string;
}

export interface OfflineQueueItem {
  id: string;
  type: "voice_count" | "invoice_scan" | "punch_in";
  summary: string;
  outletId: OutletId;
  queuedAt: string;
}

export interface ServAIState {
  isAuthenticated: boolean;
  activeRole: UserRole;
  activeOutletId: OutletId;
  isOfflineMode: boolean;
  offlineQueue: OfflineQueueItem[];
  rosterOptimized: boolean;
  outlets: Outlet[];
  users: DemoUser[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  balances: InventoryBalance[];
  wasteLogs: WasteLog[];
  invoices: InvoiceRecord[];
  opsMessages: OpsMessage[];
  prepTasks: PrepTask[];
  shifts: ShiftEntry[];
  attendance: AttendanceRecord[];
  shiftSwaps: ShiftSwapRequest[];
  salaryAdvances: SalaryAdvanceRequest[];
  posSalesEvents: PosSaleEvent[];
  rushSimulatedCount: number;
  lastUpdated: string;
}
