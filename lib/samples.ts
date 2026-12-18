export interface SampleOrder {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_ORDERS: SampleOrder[] = [
  {
    id: "grocery",
    label: "Grocery order",
    text: "Assalamualaikum, Ahmed from Lahore. 10 LED Bulb Rs 250 each, 5 Ceiling Fan Rs 1050 each. Delivery Gulberg Lahore. Total confirm kar dein.",
  },
  {
    id: "tissue",
    label: "Tissue order",
    text: "Demo Mart Lahore order: 20 boxes Facial Tissue 150 Sheets Rs 4500 each, 15 boxes Toilet Roll Premium Rs 3600 each. Dispatch kal subah.",
  },
  {
    id: "electronics",
    label: "Electronics order",
    text: "Sara from Karachi: 2 Kitchen Towel Roll Rs 5200 each, 4 Napkin Tissue Rs 2800 each. Address Clifton Karachi.",
  },
];

export const MAX_ORDER_TEXT_LENGTH = 4000;
