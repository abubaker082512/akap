import type { Timestamp } from 'firebase/firestore';

export type FirestoreTime = Timestamp | string | number | Date | null | undefined;

export interface InstallmentItem {
  number?: number;
  month?: number;
  dueDate?: string;
  amount?: number | string;
  status?: string;
}

export interface LoanApplication {
  id: string;
  uid?: string;
  userId?: string;
  email?: string;
  name?: string;
  cnic?: string;
  phone?: string;
  education?: string;
  maritalStatus?: string;
  jobType?: string;
  income?: string;
  loanType?: string;
  loanAmount?: string | number;
  loanPeriod?: string;
  monthlyInstallment?: string | number;
  guarantorName?: string;
  guarantorPhone?: string;
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
  cnicFront?: string;
  cnicBack?: string;
  bill?: string;
  selfie?: string;
  feeReceiptUrl?: string;
  feeStatus?: string;
  feeAmount?: string | number;
  status?: string;
  isSubmitted?: boolean;
  step4Completed?: boolean;
  installments?: InstallmentItem[];
  createdAt?: FirestoreTime;
  submittedAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
  approvedAt?: FirestoreTime;
  disbursedAt?: FirestoreTime;
}

export interface FeeConfig {
  feeAmount: string;
  paymentMethod: string;
  accountTitle: string;
  accountNumber: string;
  altPaymentMethod?: string;
  altAccountTitle?: string;
  altAccountNumber?: string;
}

export interface HelpCenterConfig {
  phone: string;
  whatsapp: string;
  email: string;
  showCallButton: boolean;
  showWhatsAppButton: boolean;
  supportActionType?: string;
}

export interface PolicySection {
  title: string;
  content: string;
}

export interface PrivacyPolicyData {
  title: string;
  lastUpdated?: string;
  sections: PolicySection[];
}

export interface WalletDoc {
  balance?: number;
  totalLoan?: number;
  remainingBalance?: number;
  paidAmount?: number;
  totalWithdrawn?: number;
  updatedAt?: FirestoreTime;
}

export interface ChatMessage {
  id: string;
  senderId?: string;
  text?: string;
  type?: string;
  mediaUrl?: string;
  timestamp?: FirestoreTime;
}

export interface ComplaintDoc {
  id: string;
  uid?: string;
  name?: string;
  cnic?: string;
  phone?: string;
  email?: string;
  category?: string;
  details?: string;
  status?: string;
  screenshot?: string;
  complaintNumber?: string;
  time?: FirestoreTime;
}
