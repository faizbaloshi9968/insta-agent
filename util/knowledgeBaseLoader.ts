/**
 * Knowledge Base Loader - Phase 2
 * 
 * Loads and structures knowledge from multiple sources:
 * - FAQs
 * - Company info
 * - Branch data
 * - Product catalog
 */

import * as fs from 'fs';
import * as path from 'path';
import knowledgeBaseVectorizer, { KnowledgeItem } from './knowledgeBaseVectorizer';

class KnowledgeBaseLoader {
  private loadedItems: KnowledgeItem[] = [];

  /**
   * Load all knowledge sources and build index
   */
  async loadAll(): Promise<void> {
    console.log('📚 Loading knowledge base from all sources...');

    try {
      // Load FAQs
      await this.loadFAQs();

      // Load company info
      await this.loadCompanyInfo();

      // Load branch info
      await this.loadBranchInfo();

      // Load product knowledge
      await this.loadProductKnowledge();

      // Build vector index
      knowledgeBaseVectorizer.buildIndex(this.loadedItems);

      console.log(`✅ Knowledge base loaded: ${this.loadedItems.length} items`);
      
      // Show stats
      const stats = knowledgeBaseVectorizer.getStats();
      console.log('📊 KB Stats:', stats);

    } catch (error) {
      console.error('❌ Error loading knowledge base:', error);
      throw error;
    }
  }

  /**
   * Load FAQs from JSON
   */
  private async loadFAQs(): Promise<void> {
    try {
      const faqPath = path.join(__dirname, '../data/knowledge/faqs.json');
      const data = JSON.parse(fs.readFileSync(faqPath, 'utf8'));

      data.faqs.forEach((faq: any, idx: number) => {
        // Detect language
        const language = this.detectLanguage(faq.question);

        // Extract keywords
        const keywords = this.extractKeywords(faq.question + ' ' + faq.answer);

        this.loadedItems.push({
          id: `faq-${idx}`,
          question: faq.question,
          answer: faq.answer,
          intent: this.mapToIntent(faq.question),
          keywords,
          language,
          category: 'faq'
        });
      });

      console.log(`  ✓ Loaded ${data.faqs.length} FAQs`);
    } catch (error) {
      console.warn('  ⚠️ Could not load FAQs:', error);
    }
  }

  /**
   * Load company information
   */
  private async loadCompanyInfo(): Promise<void> {
    try {
      const infoPath = path.join(__dirname, '../data/knowledge/company_info.json');
      const data = JSON.parse(fs.readFileSync(infoPath, 'utf8'));

      // Store hours
      if (data.storeHours) {
        this.loadedItems.push({
          id: 'company-hours',
          question: 'What are your store hours?',
          answer: `Our store hours are: ${data.storeHours}`,
          intent: 'inquiry',
          keywords: ['hours', 'time', 'open', 'close', 'ساعات', 'وقت'],
          language: 'both',
          category: 'company_info'
        });

        this.loadedItems.push({
          id: 'company-hours-ar',
          question: 'ما هي ساعات العمل؟',
          answer: `ساعات العمل: ${data.storeHours}`,
          intent: 'inquiry',
          keywords: ['ساعات', 'وقت', 'متى', 'مفتوح'],
          language: 'ar',
          category: 'company_info'
        });
      }

      // Contact info
      if (data.phoneNumber) {
        this.loadedItems.push({
          id: 'company-contact',
          question: 'How can I contact you?',
          answer: `You can reach us at: Phone: ${data.phoneNumber}, Email: ${data.contactEmail}`,
          intent: 'inquiry',
          keywords: ['contact', 'phone', 'email', 'call', 'تواصل', 'رقم', 'هاتف'],
          language: 'both',
          category: 'company_info'
        });
      }

      console.log(`  ✓ Loaded company information`);
    } catch (error) {
      console.warn('  ⚠️ Could not load company info:', error);
    }
  }

  /**
   * Load branch information
   */
  private async loadBranchInfo(): Promise<void> {
    try {
      const branchPath = path.join(__dirname, '../data/knowledge/branches.json');
      const data = JSON.parse(fs.readFileSync(branchPath, 'utf8'));

      // Handle both array and object formats
      const branches = Array.isArray(data) ? data : 
                      data.branches ? data.branches : 
                      Object.values(data);

      branches.forEach((branch: any, idx: number) => {
        const branchName = branch.name || branch.nameAr;
        const branchLocation = branch.location;
        const branchPhone = branch.phone || branch.contact_number;

        // English version
        this.loadedItems.push({
          id: `branch-${idx}-en`,
          question: `Where is ${branchName}?`,
          answer: `${branchName} is located at ${branchLocation}. Phone: ${branchPhone}`,
          intent: 'inquiry',
          keywords: ['branch', 'location', 'where', 'address', branchName.toLowerCase(), 
                     'khuwair', 'salalah', 'sohar', 'store'],
          language: 'en',
          category: 'branches'
        });

        // Arabic version
        if (branch.nameAr) {
          this.loadedItems.push({
            id: `branch-${idx}-ar`,
            question: `أين فرع ${branch.nameAr}؟`,
            answer: `فرع ${branch.nameAr} يقع في ${branchLocation}. رقم الهاتف: ${branchPhone}`,
            intent: 'inquiry',
            keywords: ['فرع', 'موقع', 'أين', 'عنوان', 'الخوير', 'صلالة', 'صحار', 'محل'],
            language: 'ar',
            category: 'branches'
          });
        }
      });

      console.log(`  ✓ Loaded ${branches.length} branches (${branches.length * 2} KB items)`);
    } catch (error) {
      console.warn('  ⚠️ Could not load branch info:', error);
    }
  }

  /**
   * Load product knowledge
   */
  private async loadProductKnowledge(): Promise<void> {
    // Add common product questions (English + Arabic variants)
    const productKnowledge = [
      {
        id: 'product-warranty-en',
        question: 'What is your warranty policy?',
        answer: 'All products come with manufacturer warranty. We provide full support during the warranty period.',
        intent: 'inquiry',
        keywords: ['warranty', 'guarantee', 'policy', 'coverage', 'protection', 'support'],
        language: 'en' as const,
        category: 'products'
      },
      {
        id: 'product-warranty-ar',
        question: 'ما هو الضمان؟',
        answer: 'جميع المنتجات تأتي مع ضمان الشركة المصنعة. نوفر دعم كامل خلال فترة الضمان.',
        intent: 'inquiry',
        keywords: ['ضمان', 'كفالة', 'حماية', 'صيانة'],
        language: 'ar' as const,
        category: 'products'
      },
      {
        id: 'product-delivery-en',
        question: 'Do you offer delivery?',
        answer: 'Yes, we offer same-day delivery in Muscat and next-day for other areas in Oman.',
        intent: 'inquiry',
        keywords: ['delivery', 'shipping', 'ship', 'send', 'transport', 'courier'],
        language: 'en' as const,
        category: 'products'
      },
      {
        id: 'product-delivery-ar',
        question: 'عندكم توصيل؟',
        answer: 'نعم، نوفر توصيل نفس اليوم في مسقط واليوم التالي لباقي مناطق عمان.',
        intent: 'inquiry',
        keywords: ['توصيل', 'شحن', 'إرسال', 'نقل', 'ديلفري'],
        language: 'ar' as const,
        category: 'products'
      },
      {
        id: 'product-payment-en',
        question: 'What payment methods do you accept?',
        answer: 'We accept cash, credit cards, and bank transfers.',
        intent: 'inquiry',
        keywords: ['payment', 'pay', 'methods', 'cash', 'card', 'credit', 'transfer', 'visa'],
        language: 'en' as const,
        category: 'products'
      },
      {
        id: 'product-payment-ar',
        question: 'كيف أدفع؟',
        answer: 'نقبل الدفع نقداً، بطاقات الائتمان، والتحويل البنكي.',
        intent: 'inquiry',
        keywords: ['دفع', 'سداد', 'نقدي', 'بطاقة', 'تحويل', 'فيزا'],
        language: 'ar' as const,
        category: 'products'
      },
      {
        id: 'product-custom-build-en',
        question: 'Can you build a custom PC?',
        answer: 'Yes! We offer custom PC building services. Tell us your budget and requirements.',
        intent: 'inquiry',
        keywords: ['custom', 'build', 'assemble', 'gaming', 'pc', 'computer', 'setup'],
        language: 'en' as const,
        category: 'products'
      },
      {
        id: 'product-custom-build-ar',
        question: 'تقدرون تجمعون كمبيوتر؟',
        answer: 'نعم! نوفر خدمة تجميع الأجهزة المخصصة. خبرنا بميزانيتك ومتطلباتك.',
        intent: 'inquiry',
        keywords: ['تجميع', 'مخصص', 'كمبيوتر', 'جهاز', 'قيمنق', 'العاب'],
        language: 'ar' as const,
        category: 'products'
      },
      {
        id: 'hours-en',
        question: 'What are your store hours?',
        answer: 'We are open Sunday-Thursday 9AM-10PM, Friday 2PM-10PM, and Saturday 9AM-10PM.',
        intent: 'inquiry',
        keywords: ['hours', 'time', 'open', 'close', 'schedule', 'when'],
        language: 'en' as const,
        category: 'company_info'
      },
      {
        id: 'hours-ar',
        question: 'ما هي ساعات العمل؟',
        answer: 'نحن مفتوحون من الأحد-الخميس 9 صباحاً-10 مساءً، الجمعة 2-10 مساءً، والسبت 9 صباحاً-10 مساءً.',
        intent: 'inquiry',
        keywords: ['ساعات', 'وقت', 'مفتوح', 'مغلق', 'متى', 'دوام'],
        language: 'ar' as const,
        category: 'company_info'
      },
      {
        id: 'contact-en',
        question: 'How can I contact you?',
        answer: 'You can reach us at +968 2444 5555 or email support@mobpc.om',
        intent: 'inquiry',
        keywords: ['contact', 'phone', 'email', 'call', 'reach', 'number'],
        language: 'en' as const,
        category: 'company_info'
      },
      {
        id: 'contact-ar',
        question: 'كيف أتواصل معكم؟',
        answer: 'يمكنك التواصل معنا على +968 2444 5555 أو عبر البريد support@mobpc.om',
        intent: 'inquiry',
        keywords: ['تواصل', 'هاتف', 'رقم', 'اتصال', 'ايميل'],
        language: 'ar' as const,
        category: 'company_info'
      }
    ];

    productKnowledge.forEach(item => {
      this.loadedItems.push(item);
    });

    console.log(`  ✓ Loaded ${productKnowledge.length} product knowledge items`);
  }

  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    // Simple keyword extraction (can be enhanced with NLP)
    const words = text
      .toLowerCase()
      .replace(/[^\w\s\u0600-\u06FF]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2); // Filter short words

    // Remove duplicates
    return [...new Set(words)];
  }

  /**
   * Map question to intent
   */
  private mapToIntent(question: string): string {
    const lowerQ = question.toLowerCase();

    if (lowerQ.includes('where') || lowerQ.includes('أين') || lowerQ.includes('location')) {
      return 'inquiry';
    }
    if (lowerQ.includes('how much') || lowerQ.includes('price') || lowerQ.includes('كم') || lowerQ.includes('سعر')) {
      return 'price_check';
    }
    if (lowerQ.includes('available') || lowerQ.includes('stock') || lowerQ.includes('متوفر') || lowerQ.includes('عندكم')) {
      return 'availability_check';
    }
    if (lowerQ.includes('contact') || lowerQ.includes('phone') || lowerQ.includes('تواصل')) {
      return 'inquiry';
    }

    return 'inquiry'; // Default
  }

  /**
   * Detect language
   */
  private detectLanguage(text: string): 'ar' | 'en' | 'both' {
    const arabicPattern = /[\u0600-\u06FF]/;
    const englishPattern = /[a-zA-Z]/;

    const hasArabic = arabicPattern.test(text);
    const hasEnglish = englishPattern.test(text);

    if (hasArabic && hasEnglish) return 'both';
    if (hasArabic) return 'ar';
    return 'en';
  }

  /**
   * Get all loaded items
   */
  getItems(): KnowledgeItem[] {
    return this.loadedItems;
  }

  /**
   * Search knowledge base
   */
  search(query: string, intent?: string, topK: number = 5) {
    return knowledgeBaseVectorizer.search(query, intent, topK);
  }

  /**
   * Find best match
   */
  findBestMatch(query: string, intent?: string) {
    return knowledgeBaseVectorizer.findBestMatch(query, intent);
  }
}

// Export singleton
const knowledgeBaseLoader = new KnowledgeBaseLoader();
export default knowledgeBaseLoader;
