export interface SampleOrder {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_ORDERS: SampleOrder[] = [
  {
    id: "grocery",
    label: "Grocery order",
    text: "Assalamualaikum, Ahmed from Lahore. Phone 0300-1234567. 10 Sugar 1kg Rs 250 each, 5 Cooking Oil 5L Rs 1050 each. Delivery Gulberg Lahore. Total confirm kar dein.",
  },
  {
    id: "tissue",
    label: "Tissue order",
    text: "Sara from Lahore: 20 boxes Facial Tissue 150 Sheets Rs 4500 each, 15 boxes Toilet Roll Premium Rs 3600 each. Delivery Johar Town Lahore. Dispatch kal subah.",
  },
  {
    id: "electronics",
    label: "Electronics order",
    text: "Ali from Islamabad: 10 LED Bulb Rs 250 each, 5 Ceiling Fan Rs 1050 each. Address Blue Area Islamabad.",
  },
];

export const MAX_ORDER_TEXT_LENGTH = 4000;
