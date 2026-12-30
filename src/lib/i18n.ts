import type { StockStatus } from "./types";

export type Language = "en" | "hi";

export interface Dictionary {
  demoBar: string;
  ownerLogin: string;
  publicPageLabel: string;
  eyebrow: string;
  viewStock: string;
  callPharmacy: string;
  infoOnly: string;
  qrEyebrow: string;
  qrTitle: string;
  qrHint: string;
  licenceTitle: string;
  licenceNumber: string;
  licenceHolder: string;
  validUntil: string;
  issuedBy: string;
  pharmacistTitle: string;
  registrationNo: string;
  qualification: string;
  stockCardTitle: string;
  stockCardSubtitle: string;
  updatedOn: string;
  disclaimerTitle: string;
  disclaimerBody: string;
  stockEyebrow: string;
  stockTitle: string;
  stockSubtitle: string;
  searchPlaceholder: string;
  allCategories: string;
  availableOnly: string;
  showingCount: string;
  clearFilters: string;
  noResultsTitle: string;
  noResultsBody: string;
  noStockTitle: string;
  noStockBody: string;
  saltLabel: string;
  packLabel: string;
  rxRequired: string;
  stockFootnote: string;
  noticeEyebrow: string;
  noticeTitle: string;
  noticePoint1: string;
  noticePoint2: string;
  noticePoint3: string;
  visitEyebrow: string;
  visitTitle: string;
  addressLabel: string;
  phoneLabel: string;
  directions: string;
  callNow: string;
  onThisPage: string;
  onThisPageLicence: string;
  onThisPagePharmacist: string;
  onThisPageStock: string;
  onThisPageVisit: string;
  footerInfo: string;
  footerDemo: string;
  footerRights: string;
  footerSource: string;
  reportPage: string;
  viewLicence: string;
  status: Record<StockStatus, string>;
  categories: Record<string, string>;
}

const en: Dictionary = {
  demoBar:
    "Demo listing — sample data for illustration. Not an official FSDA page.",
  ownerLogin: "Owner login",
  publicPageLabel: "Public information page",
  eyebrow: "Retail pharmacy · Uttar Pradesh",
  viewStock: "View medicine stock",
  callPharmacy: "Call pharmacy",
  infoOnly: "For information only · Medicines are not sold online",
  qrEyebrow: "At the billing counter",
  qrTitle: "Scan to see this pharmacy's public information",
  qrHint: "Drug licence · Registered pharmacist · Weekly medicine stock",
  licenceTitle: "Drug licence",
  licenceNumber: "Licence number",
  licenceHolder: "Licence holder",
  validUntil: "Valid until",
  issuedBy: "Issued by",
  pharmacistTitle: "Registered pharmacist",
  registrationNo: "Registration no.",
  qualification: "Qualification",
  stockCardTitle: "Weekly medicine stock",
  stockCardSubtitle: "Updated by the pharmacy every week.",
  updatedOn: "Last updated {date}",
  disclaimerTitle: "Please note",
  disclaimerBody:
    "This page shares pharmacy information and stock status only. It is not an online pharmacy. Call ahead to confirm availability, and carry a valid prescription for prescription medicines.",
  stockEyebrow: "Medicine stock",
  stockTitle: "What's available this week",
  stockSubtitle:
    "Search by medicine or salt name. Stock is updated weekly, so call before visiting for items marked low or out of stock.",
  searchPlaceholder: "Search medicine, salt or brand…",
  allCategories: "All",
  availableOnly: "Available only",
  showingCount: "Showing {shown} of {total} medicines",
  clearFilters: "Clear filters",
  noResultsTitle: "No medicines match your search",
  noResultsBody: "Try a different spelling or clear the filters.",
  noStockTitle: "No medicines listed yet",
  noStockBody: "Please call the pharmacy to check availability.",
  saltLabel: "Salt",
  packLabel: "Pack",
  rxRequired: "Prescription required",
  stockFootnote:
    "Availability is indicative and may change during the day. This list is not an offer to sell online.",
  noticeEyebrow: "Before you visit",
  noticeTitle: "Information, not an online pharmacy",
  noticePoint1:
    "No medicine is sold or delivered through this website.",
  noticePoint2:
    "Stock is updated weekly, so call to confirm availability.",
  noticePoint3:
    "Prescription medicines are dispensed only against a valid doctor's prescription.",
  visitEyebrow: "Visit the pharmacy",
  visitTitle: "Find us at the counter",
  addressLabel: "Address",
  phoneLabel: "Phone",
  directions: "Get directions",
  callNow: "Call now",
  onThisPage: "On this page",
  onThisPageLicence: "Drug licence details",
  onThisPagePharmacist: "Registered pharmacist",
  onThisPageStock: "Weekly medicine stock",
  onThisPageVisit: "Address & contact",
  footerInfo:
    "This is a public information page for {name}. It is not an online pharmacy; no medicines are sold through this website. Prescription medicines are dispensed only against a valid prescription.",
  footerDemo:
    "Demo listing: the pharmacy name, licence number, registration number, photo and stock are sample data for illustration.",
  footerRights:
    "Product names and manufacturer names belong to their respective owners.",
  footerSource: "Information provided by the pharmacy.",
  reportPage: "Report a problem with this page",
  viewLicence: "View licence copy",
  status: {
    in_stock: "In stock",
    low_stock: "Low stock",
    out_of_stock: "Out of stock",
  },
  categories: {
    "Fever & Pain": "Fever & Pain",
    "Diabetes Care": "Diabetes Care",
    "Heart Care": "Heart Care",
    Antibiotics: "Antibiotics",
    Respiratory: "Respiratory",
    "Digestive Care": "Digestive Care",
    "Vitamins & Supplements": "Vitamins & Supplements",
    "Baby & Mother Care": "Baby & Mother Care",
    "Skin Care": "Skin Care",
    "Devices & First Aid": "Devices & First Aid",
  },
};

const hi: Dictionary = {
  demoBar:
    "डेमो लिस्टिंग — केवल उदाहरण के लिए नमूना डेटा। यह आधिकारिक FSDA पृष्ठ नहीं है।",
  ownerLogin: "मालिक लॉगिन",
  publicPageLabel: "सार्वजनिक जानकारी पृष्ठ",
  eyebrow: "रिटेल फार्मेसी · उत्तर प्रदेश",
  viewStock: "दवाओं का स्टॉक देखें",
  callPharmacy: "फ़ार्मेसी पर कॉल करें",
  infoOnly: "केवल जानकारी के लिए · दवाएँ ऑनलाइन नहीं बेची जातीं",
  qrEyebrow: "बिलिंग काउंटर पर",
  qrTitle: "इस फ़ार्मेसी की सार्वजनिक जानकारी देखने के लिए स्कैन करें",
  qrHint: "ड्रग लाइसेंस · पंजीकृत फ़ार्मासिस्ट · साप्ताहिक दवा स्टॉक",
  licenceTitle: "ड्रग लाइसेंस",
  licenceNumber: "लाइसेंस नंबर",
  licenceHolder: "लाइसेंस धारक",
  validUntil: "मान्यता तिथि",
  issuedBy: "जारीकर्ता",
  pharmacistTitle: "पंजीकृत फ़ार्मासिस्ट",
  registrationNo: "पंजीकरण संख्या",
  qualification: "योग्यता",
  stockCardTitle: "साप्ताहिक दवा स्टॉक",
  stockCardSubtitle: "फ़ार्मेसी द्वारा हर सप्ताह अपडेट किया जाता है।",
  updatedOn: "अंतिम अपडेट: {date}",
  disclaimerTitle: "कृपया ध्यान दें",
  disclaimerBody:
    "यह पृष्ठ केवल फ़ार्मेसी की जानकारी और स्टॉक की स्थिति दिखाता है। यह ऑनलाइन फ़ार्मेसी नहीं है। उपलब्धता की पुष्टि के लिए पहले कॉल करें और पर्चे वाली दवाओं के लिए वैध पर्चा साथ लाएँ।",
  stockEyebrow: "दवाओं का स्टॉक",
  stockTitle: "इस सप्ताह क्या उपलब्ध है",
  stockSubtitle:
    "दवा या साल्ट के नाम से खोजें। स्टॉक हर सप्ताह अपडेट होता है, इसलिए कम या समाप्त स्टॉक वाली दवाओं के लिए आने से पहले कॉल करें।",
  searchPlaceholder: "दवा, साल्ट या ब्रांड खोजें…",
  allCategories: "सभी",
  availableOnly: "केवल उपलब्ध",
  showingCount: "{total} में से {shown} दवाएँ दिखाई गई हैं",
  clearFilters: "फ़िल्टर हटाएँ",
  noResultsTitle: "आपकी खोज से कोई दवा नहीं मिली",
  noResultsBody: "कोई दूसरी स्पेलिंग आज़माएँ या फ़िल्टर हटाएँ।",
  noStockTitle: "अभी कोई दवा सूचीबद्ध नहीं है",
  noStockBody: "उपलब्धता जानने के लिए कृपया फ़ार्मेसी को कॉल करें।",
  saltLabel: "साल्ट",
  packLabel: "पैक",
  rxRequired: "पर्चा आवश्यक",
  stockFootnote:
    "उपलब्धता सांकेतिक है और दिन में बदल सकती है। यह सूची ऑनलाइन बिक्री का प्रस्ताव नहीं है।",
  noticeEyebrow: "आने से पहले",
  noticeTitle: "यह जानकारी है, ऑनलाइन फ़ार्मेसी नहीं",
  noticePoint1:
    "इस वेबसाइट से कोई दवा नहीं बेची या डिलीवर नहीं की जाती।",
  noticePoint2:
    "स्टॉक हर सप्ताह अपडेट होता है, इसलिए उपलब्धता की पुष्टि के लिए कॉल करें।",
  noticePoint3:
    "पर्चे वाली दवाएँ केवल वैध डॉक्टर के पर्चे पर ही दी जाती हैं।",
  visitEyebrow: "फ़ार्मेसी पर आएँ",
  visitTitle: "काउंटर पर हमें खोजें",
  addressLabel: "पता",
  phoneLabel: "फ़ोन",
  directions: "दिशा-निर्देश पाएँ",
  callNow: "अभी कॉल करें",
  onThisPage: "इस पृष्ठ पर",
  onThisPageLicence: "ड्रग लाइसेंस का विवरण",
  onThisPagePharmacist: "पंजीकृत फ़ार्मासिस्ट",
  onThisPageStock: "साप्ताहिक दवा स्टॉक",
  onThisPageVisit: "पता और संपर्क",
  footerInfo:
    "यह {name} का सार्वजनिक जानकारी पृष्ठ है। यह ऑनलाइन फ़ार्मेसी नहीं है; इस वेबसाइट से कोई दवा नहीं बेची जाती। पर्चे वाली दवाएँ केवल वैध पर्चे पर दी जाती हैं।",
  footerDemo:
    "डेमो लिस्टिंग: फ़ार्मेसी का नाम, लाइसेंस नंबर, पंजीकरण संख्या, फ़ोटो और स्टॉक केवल उदाहरण के लिए नमूना डेटा हैं।",
  footerRights:
    "उत्पाद और निर्माता के नाम उनके संबंधित स्वामियों के हैं।",
  footerSource: "जानकारी फ़ार्मेसी द्वारा दी गई है।",
  reportPage: "इस पेज की समस्या बताएँ",
  viewLicence: "लाइसेंस की कॉपी देखें",
  status: {
    in_stock: "उपलब्ध",
    low_stock: "सीमित स्टॉक",
    out_of_stock: "स्टॉक में नहीं",
  },
  categories: {
    "Fever & Pain": "बुखार और दर्द",
    "Diabetes Care": "डायबिटीज़ देखभाल",
    "Heart Care": "हृदय देखभाल",
    Antibiotics: "एंटीबायोटिक्स",
    Respiratory: "श्वसन",
    "Digestive Care": "पाचन देखभाल",
    "Vitamins & Supplements": "विटामिन और सप्लीमेंट",
    "Baby & Mother Care": "शिशु और मातृ देखभाल",
    "Skin Care": "त्वचा देखभाल",
    "Devices & First Aid": "उपकरण और प्राथमिक चिकित्सा",
  },
};

export function getDictionary(language: Language): Dictionary {
  return language === "hi" ? hi : en;
}

export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
) {
  return Object.entries(values).reduce(
    (result, [key, value]) =>
      result.replaceAll(`{${key}}`, String(value)),
    template,
  );
}
