import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { cleanDigits, formatCnic } from './utils';

export interface BotReplyResult {
  messages?: { type: 'text'; text: string }[];
  reply?: string | null;
}

async function fetchFeeInfo() {
  let fee = '5,500';
  let method = 'Easypaisa';
  let title = '';
  let number = '';
  try {
    const snap = await getDoc(doc(db, 'settings', 'fee_config'));
    if (snap.exists()) {
      const d = snap.data();
      if (d.feeAmount) fee = String(d.feeAmount);
      if (d.paymentMethod) method = String(d.paymentMethod);
      if (d.accountTitle) title = String(d.accountTitle);
      if (d.accountNumber) number = String(d.accountNumber);
    }
  } catch {
    // keep defaults
  }
  return { fee, method, title, number };
}

/**
 * Exact TypeScript port of E:\Akhuwat Apps\Akhuwat foundation\lib\services\rule_based_bot_service.dart
 */
export async function processBotMessage(text: string): Promise<BotReplyResult> {
  const msg = text.toLowerCase().trim();

  if (msg === 'check loan status' || msg === 'status') {
    return { reply: 'Please apna CNIC number enter karein.' };
  }

  if (msg.startsWith('check loan status — cnic:')) {
    const rawCnic = text.split(/cnic:/i).pop()?.trim() || '';
    return checkLoanStatus(rawCnic);
  }

  if (msg === 'apply' || msg === 'how to apply') {
    return {
      reply:
        'Agar aap loan apply karna chahte hain to Home Page par jayein. Wahan Apply Now button available hai. Click karke apply karein aur mujhe update kar dein. ✨',
    };
  }

  if (msg === 'complaint') {
    return {
      reply:
        'Agar aap kisi bhi issue ya complaint report karna chahte hain, to kindly apna masla clearly aur detail ke sath mention karein.\n\n❓ Aap kis type ki complaint submit karna chahte hain?\n📌 Please apna issue properly describe karein taake hum aap ko behtar aur fast assistance provide kar saken.\n\n🙏 Aap ki complaint ko priority ke sath review kiya jayega. Thank you.',
    };
  }

  if (
    msg === 'registration fee' ||
    msg === 'fee' ||
    msg === 'processing fee' ||
    msg === 'loan fee' ||
    msg.includes('fee kitni hai')
  ) {
    const { fee, method, title, number } = await fetchFeeInfo();
    const accountDetails = title
      ? `\n\n💳 Account Details:\nMethod: ${method}\nTitle: ${title}\nNumber: ${number}`
      : '';
    return {
      reply: `Agar aap ne loan ke liye apply kar diya hai, to aap ki file registration fee Rs. ${fee} hai.${accountDetails}\n\n📌 Kindly registration fee submit karke payment ka screenshot share kar dein.\n\n✅ Screenshot receive hone ke baad verification complete karke, InshaAllah aap ka loan within 30 minutes distribute kar diya jayega.💸\n\nThank you for choosing our service.`,
    };
  }

  if (
    msg.includes('hi') ||
    msg.includes('hello') ||
    msg.includes('salam') ||
    msg.includes('assalam')
  ) {
    return { reply: 'Assalamualaikum. Kya madad chahiye? Neeche se select karein' };
  }

  if (
    msg.includes('scam') ||
    msg.includes('fraud') ||
    msg.includes('fake') ||
    msg.includes('real')
  ) {
    return {
      reply: 'No sir, it is not scam. Be fikar ho kar process complete karein. Hum SECP se registered hain.',
    };
  }

  if (msg.includes('address') || msg.includes('office') || msg.includes('location')) {
    return { reply: 'Humara office address ye hai:\nBahria Town, F5 Block 7, Karachi' };
  }

  return { reply: null };
}

async function checkLoanStatus(rawCnic: string): Promise<BotReplyResult> {
  try {
    const { fee, method, title, number } = await fetchFeeInfo();
    const accountDetails = title
      ? `\n\nAccount Details for Fee Submission:\n• 💼 Method: ${method}\n• 👤 Title: ${title}\n• 🔢 Account Number: ${number}`
      : '';

    const feeMessageTemplate = `🎉✨ Congratulations! ✨🎉
Your Loan File Has Been Successfully Transferred to You 📄

📌 Please check your details carefully.

💳 Registration Fee Required: Rs. ${fee}

Agar aap ne abhi tak registration fee submit nahi ki hai to kindly payment complete karein taake aap ka registration process complete ho sake aur aap ka loan aap ko transfer karwaya ja sake.${accountDetails}

📤 Fee submit karne ke baad payment ka screenshot humein zaroor share karein for confirmation 📸

🙏 Thank you for your cooperation.`;

    const digits = cleanDigits(rawCnic);
    const formatted = digits.length === 13 ? formatCnic(digits) : rawCnic.trim();
    const candidates = Array.from(new Set([rawCnic.trim(), digits, formatted].filter(Boolean)));

    const snap = await getDocs(
      query(
        collection(db, 'loan_applications'),
        where('cnic', 'in', candidates),
        limit(1)
      )
    );

    if (!snap.empty) {
      const data = snap.docs[0].data();
      const status = String(data.status || '').toLowerCase();
      const amount = String(data.loanAmount ?? 'N/A');
      const emi = String(data.monthlyInstallment ?? 'N/A');
      const duration = String(data.loanPeriod ?? 'N/A');
      const userName = String(data.name ?? 'Applicant');
      const userCnic = String(data.cnic ?? formatted);
      const details = `\n\n👤 Applicant Details:\nName: ${userName}\nCNIC: ${userCnic}\n\n📝 Details:\nAmount: PKR ${amount}\nInstallment: PKR ${emi}\nDuration: ${duration}`;

      let replyText: string;
      if (status === 'pending') {
        replyText = `Aap ka status Pending hai. Registration fee submit hone ke baad 30 minutes ke andar loan distribute ho jayega.${details}`;
      } else if (status === 'approved') {
        replyText = `Mubarak ho! Aap ka loan Approve ho chuka hai.${details}`;
      } else if (status === 'rejected') {
        replyText =
          'Afsos, aap ki application abhi Reject kar di gayi hai. Mazeed maloomat ke liye humari support team se raabta karein.';
      } else if (status === 'fee processing' || status === 'processing') {
        replyText = `Aap ka loan abhi Processing mein hai. Please fee verification ka intezar karein.${details}`;
      } else {
        replyText = `Aap ka current status: ${status.toUpperCase()} hai.${details}`;
      }

      return {
        messages: [
          { type: 'text', text: replyText },
          { type: 'text', text: feeMessageTemplate },
        ],
      };
    }

    return {
      messages: [
        {
          type: 'text',
          text: `CNIC ${formatted} par abhi koi application nahi mili. Agar aap ne apply nahi kiya to Home screen se "Apply Now" par click karein.`,
        },
        { type: 'text', text: feeMessageTemplate },
      ],
    };
  } catch {
    return {
      reply: 'Abhi system check karne mein masla aa raha hai. Thori dair baad try karein.',
    };
  }
}
