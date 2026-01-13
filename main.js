const SHA256 = require("crypto-js/sha256"); // استيراد دالة SHA-256 للتشفير 
class Transaction { 
  constructor(fromAddress, toAddress, amount) { // دالة بناء المعاملة
    this.fromAddress = fromAddress; // عنوان المرسل
    this.toAddress = toAddress; // عنوان المستلم
    this.amount = amount; // المبلغ
  }
}

class Block {
  constructor(timestamp, transactions, previousHash = "") { // بناء البلوك
    this.timestamp = timestamp; // وقت إنشاء البلوك
    this.transactions = transactions; // معاملات داخل البلوك 
    this.previousHash = previousHash; // هاش البلوك السابق 
    this.nonce = 0; // رقم نغيره أثناء التعدين
    this.hash = this.calculateHash(); // هاش البلوك الحالي 
  }

  calculateHash() { // حساب الهاش للبلوك
    return SHA256( // تطبيق SHA-256 على نص يمثل محتوى البلوك
      this.previousHash + // تضمين هاش السابق حتى يرتبطوا
      this.timestamp + // تضمين الوقت
      JSON.stringify(this.transactions) + // تحويل المعاملات لنص
      this.nonce // تضمين الـ nonce لأنه يتغير في التعدين
    ).toString(); // تحويل الناتج لسلسلة نصية
  }

  mineBlock(difficulty) { // دالة التعدين (Proof of Work)
    const target = "0".repeat(difficulty); // هاش يبدأ بعدد أصفار 
    while (this.hash.substring(0, difficulty) !== target) { // طالما الهاش لا يحقق الشرط
      this.nonce++; // زيد nonce لتغيير محتوى البلوك
      this.hash = this.calculateHash(); // احسب هاش جديد بعد تغيير nonce
    }
    console.log(`[MINED] ${this.hash} (nonce=${this.nonce})`); // طباعة الهاش 
  }
}

class Blockchain {
  constructor() { // بناء البلوك تشين
    this.chain = [this.createGenesisBlock()]; // إنشاء السلسلة وتبدأ ببلوك Genesis
    this.difficulty = 3; // الهاش يبدأ بـ 000
    this.pendingTransactions = []; // معاملات معلّقة قبل إدخالها في بلوك
    this.miningReward = 50; // مكافأة التعدين
  }

  createGenesisBlock() { // إنشاء أول بلوك (Genesis)
    return new Block( // إرجاع بلوك جديد
      Date.now(), // وقت الآن
      [new Transaction(null, "genesis", 0)], // معاملة شكلية داخل Genesis
      "0" // previousHash للـ Genesis لأنه ما في قبله بلوك
    );
  }

  getLatestBlock() { // جلب آخر بلوك بالسلسلة
    return this.chain[this.chain.length - 1]; // آخر عنصر في المصفوفة
  }

  addTransaction(transaction) { // إضافة معاملة إلى قائمة الانتظار
    if (!transaction.fromAddress || !transaction.toAddress) { // فحص وجود المرسل والمستلم
      throw new Error("Transaction must include fromAddress and toAddress"); // خطأ إذا ناقص
    }
    if (transaction.amount <= 0) { // فحص أن المبلغ موجب
      throw new Error("Transaction amount must be > 0"); // خطأ إذا المبلغ غير صحيح
    }
    this.pendingTransactions.push(transaction); // إضافة المعاملة للـ pending
  }

  minePendingTransactions(minerAddress) { // تعدين المعاملات المعلّقة
    if (this.pendingTransactions.length === 0) { // إذا ما في معاملات
      console.log("[INFO] No pending transactions to mine."); // رسالة فقط
      return; // خروج
    }

    console.log(`\n[MINING] Transactions in block: ${this.pendingTransactions.length}`); // طباعة عدد المعاملات

    const block = new Block( // إنشاء بلوك جديد
      Date.now(), // وقت الإنشاء
      this.pendingTransactions, // إدخال المعاملات المعلّقة في البلوك
      this.getLatestBlock().hash // ربطه بآخر بلوك عبر previousHash
    );

    block.mineBlock(this.difficulty); // تعدين البلوك حتى يحقق شرط الأصفار
    this.chain.push(block); // إضافة البلوك بعد تعدينه إلى السلسلة

    this.pendingTransactions = [ // إعادة ضبط المعاملات المعلّقة
      new Transaction(null, minerAddress, this.miningReward) // إضافة مكافأة التعدين كمعاملة للبلوك القادم
    ];

    console.log(`[REWARD] Miner will receive ${this.miningReward} in next block.\n`); // توضيح أن المكافأة تأتي بالبلوك التالي
  }

  getBalanceOfAddress(address) { // حساب رصيد عنوان معيّن
    let balance = 0; // البداية صفر

    for (const block of this.chain) { // المرور على كل بلوك
      for (const tx of block.transactions) { // المرور على كل معاملة داخل البلوك
        if (tx.fromAddress === address) balance -= tx.amount; // إذا المرسل: اطرح
        if (tx.toAddress === address) balance += tx.amount; // إذا المستلم: أضف
      }
    }

    return balance; // إرجاع الرصيد النهائي
  }

  isChainValid() { // التحقق من سلامة السلسلة وكشف التلاعب
    for (let i = 1; i < this.chain.length; i++) { // نبدأ من 1 لأن Genesis ما إله سابق
      const current = this.chain[i]; // البلوك الحالي
      const previous = this.chain[i - 1]; // البلوك السابق

      if (current.hash !== current.calculateHash()) { // هل الهاش تغيّر بسبب تعديل البيانات
        console.log(`[INVALID] Block ${i} hash mismatch`); // رسالة خطأ
        return false; // السلسلة غير صالحة
      }

      if (current.previousHash !== previous.hash) { // هل الربط بالسابق صحيح
        console.log(`[INVALID] Block ${i} previousHash mismatch`); // رسالة خطأ
        return false; // السلسلة غير صالحة
      }

      if (current.hash.substring(0, this.difficulty) !== "0".repeat(this.difficulty)) { // فحص شرط PoW
        console.log(`[INVALID] Block ${i} does not satisfy PoW`); // رسالة خطأ
        return false; // السلسلة غير صالحة
      }
    }

    return true; // إذا كل الفحوصات مرت السلسلة صحيحة
  }
}

// تشغيل وتجربة
const myCoin = new Blockchain(); // إنشاء بلوك تشين جديد
const userA = "UserA"; // عنوان بسيط للمستخدم الأول
const userB = "UserB"; // عنوان بسيط للمستخدم الثاني
const minerWallet = "MinerWallet"; // عنوان محفظة المعدّن

myCoin.addTransaction(new Transaction(userA, userB, 10)); // إضافة معاملة: المستخدم الأول يرسل 10 للمستخدم الثاني
myCoin.addTransaction(new Transaction(userB, userA, 3)); // إضافة معاملة: المستخدم الثاني يرسل 3 للمستخدم الأول

myCoin.minePendingTransactions(minerWallet); // تعدين أول بلوك (يحوي معاملتين)
console.log("Miner balance:", myCoin.getBalanceOfAddress(minerWallet)); // رصيد المعدّن بعد أول تعدين  0)

myCoin.minePendingTransactions(minerWallet); // تعدين ثاني بلوك (يحوي مكافأة التعدين)
console.log("Miner balance:", myCoin.getBalanceOfAddress(minerWallet)); // رصيد المعدّن بعد ثاني تعدين  50)

console.log("\nChain valid?", myCoin.isChainValid()); // فحص صحة السلسلة (true)

console.log("\n[TAMPER] Changing amount in block 1..."); // تجربة التلاعب
myCoin.chain[1].transactions[0].amount = 9999; // تغيير مبلغ داخل بلوك قديم  

console.log("Chain valid after tampering?", myCoin.isChainValid()); // فحص بعد التلاعب (false)
