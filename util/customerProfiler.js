/**
 * Customer Profiler - Advanced Customer Intelligence System
 * 
 * Tracks customer behavior, preferences, and history for:
 * - Personalized recommendations
 * - Smart upselling/cross-selling
 * - Objection handling
 * - Follow-up automation
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

class CustomerProfiler {
  constructor() {
    this.sentimentKeywords = {
      positive: ['شكرا', 'ممتاز', 'رائع', 'perfect', 'great', 'excellent', 'thanks', 'زين', 'تمام'],
      negative: ['غالي', 'expensive', 'مشكلة', 'problem', 'سيء', 'bad', 'لا يعمل', "doesn't work"],
      frustrated: ['مستحيل', 'impossible', 'دائما', 'always', 'أبدا', 'never', 'كل مرة', 'every time']
    };
  }

  /**
   * Get or create customer profile
   */
  async getOrCreateProfile(instagramId) {
    try {
      // Try to get existing profile
      const { data: existing, error: fetchError } = await supabase
        .from('customer_profiles')
        .select('*')
        .eq('instagram_id', instagramId)
        .single();

      if (existing && !fetchError) {
        console.log(`📊 Loaded profile for ${instagramId}`);
        return existing;
      }

      // Create new profile
      const { data: newProfile, error: createError } = await supabase
        .from('customer_profiles')
        .insert({
          instagram_id: instagramId,
          total_interactions: 0,
          is_active: true
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating profile:', createError);
        return null;
      }

      console.log(`✨ Created new profile for ${instagramId}`);
      return newProfile;
    } catch (error) {
      console.error('Exception in getOrCreateProfile:', error);
      return null;
    }
  }

  /**
   * Log customer interaction with intelligence
   */
  async logInteraction(instagramId, message, agentResponse, options = {}) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return;

      // Analyze message
      const sentiment = this.detectSentiment(message);
      const intent = this.detectIntent(message);

      // Log interaction
      const { error } = await supabase
        .from('customer_interactions')
        .insert({
          customer_profile_id: profile.id,
          interaction_type: options.interactionType || 'general_message',
          message_content: message,
          detected_sentiment: sentiment,
          detected_intent: intent,
          agent_response: agentResponse,
          response_quality_score: options.qualityScore || null,
          was_resolved: options.wasResolved || false,
          escalated_to_human: options.escalated || false
        });

      if (error) {
        console.error('Error logging interaction:', error);
      }
    } catch (error) {
      console.error('Exception in logInteraction:', error);
    }
  }

  /**
   * Track product inquiry
   */
  async trackProductInquiry(instagramId, productDetails) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return;

      const {
        productName,
        category,
        brand,
        inquiryType = 'availability',
        mentionedBudget,
        mentionedBranch,
        inquiryMessage,
        wasAvailable,
        quotedPrice
      } = productDetails;

      // Insert product inquiry
      await supabase
        .from('product_inquiries')
        .insert({
          customer_profile_id: profile.id,
          product_name: productName,
          product_category: category,
          brand: brand,
          inquiry_type: inquiryType,
          mentioned_budget: mentionedBudget,
          mentioned_branch: mentionedBranch,
          inquiry_message: inquiryMessage,
          was_available: wasAvailable,
          quoted_price: quotedPrice
        });

      // Update customer profile with viewed product
      await this.updateViewedProducts(profile.id, productName, category);

      console.log(`📦 Tracked inquiry: ${productName} for ${instagramId}`);
    } catch (error) {
      console.error('Exception in trackProductInquiry:', error);
    }
  }

  /**
   * Update viewed products list
   */
  async updateViewedProducts(profileId, productName, category) {
    try {
      const { data: profile } = await supabase
        .from('customer_profiles')
        .select('viewed_products, product_categories_interested')
        .eq('id', profileId)
        .single();

      if (!profile) return;

      // Update viewed products (keep last 20)
      let viewedProducts = profile.viewed_products || [];
      viewedProducts.unshift({
        name: productName,
        timestamp: new Date().toISOString()
      });
      viewedProducts = viewedProducts.slice(0, 20);

      // Update interested categories
      let categories = profile.product_categories_interested || [];
      if (category && !categories.includes(category)) {
        categories.push(category);
      }

      await supabase
        .from('customer_profiles')
        .update({
          viewed_products: viewedProducts,
          product_categories_interested: categories,
          last_viewed_product: productName,
          last_inquiry_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', profileId);
    } catch (error) {
      console.error('Error updating viewed products:', error);
    }
  }

  /**
   * Update customer budget range
   */
  async updateBudgetRange(instagramId, mentionedBudget) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return;

      // Intelligently update budget range
      const currentMin = profile.budget_range_min || mentionedBudget;
      const currentMax = profile.budget_range_max || mentionedBudget;

      const newMin = Math.min(currentMin, mentionedBudget);
      const newMax = Math.max(currentMax, mentionedBudget);

      await supabase
        .from('customer_profiles')
        .update({
          budget_range_min: newMin,
          budget_range_max: newMax,
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id);

      console.log(`💰 Updated budget range for ${instagramId}: ${newMin}-${newMax} OMR`);
    } catch (error) {
      console.error('Error updating budget:', error);
    }
  }

  /**
   * Track objection raised
   */
  async trackObjection(instagramId, objectionType, message) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return;

      let objections = profile.objections_raised || [];
      objections.push({
        type: objectionType,
        message: message,
        timestamp: new Date().toISOString()
      });

      // Keep last 10 objections
      objections = objections.slice(-10);

      await supabase
        .from('customer_profiles')
        .update({
          objections_raised: objections,
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id);

      console.log(`⚠️ Tracked objection: ${objectionType} for ${instagramId}`);
    } catch (error) {
      console.error('Error tracking objection:', error);
    }
  }

  /**
   * Get customer insights for personalized responses
   */
  async getCustomerInsights(instagramId) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return null;

      // Get recent inquiries
      const { data: recentInquiries } = await supabase
        .from('product_inquiries')
        .select('*')
        .eq('customer_profile_id', profile.id)
        .order('inquired_at', { ascending: false })
        .limit(5);

      // Get recent interactions
      const { data: recentInteractions } = await supabase
        .from('customer_interactions')
        .select('*')
        .eq('customer_profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(5);

      return {
        profile,
        recentInquiries: recentInquiries || [],
        recentInteractions: recentInteractions || [],
        
        // Intelligence flags
        isNewCustomer: profile.total_interactions < 3,
        isVIP: profile.is_vip,
        isPriceSensitive: this.detectPriceSensitivity(profile),
        preferredLanguage: profile.preferred_language,
        budgetRange: {
          min: profile.budget_range_min,
          max: profile.budget_range_max
        },
        interests: profile.product_categories_interested || [],
        recentProducts: (profile.viewed_products || []).slice(0, 5),
        commonObjections: this.analyzeObjections(profile.objections_raised || [])
      };
    } catch (error) {
      console.error('Exception in getCustomerInsights:', error);
      return null;
    }
  }

  /**
   * Detect sentiment from message
   */
  detectSentiment(message) {
    const messageLower = message.toLowerCase();

    // Check for frustrated sentiment first (stronger signal)
    for (const keyword of this.sentimentKeywords.frustrated) {
      if (messageLower.includes(keyword.toLowerCase())) {
        return 'frustrated';
      }
    }

    // Check negative
    let negativeScore = 0;
    for (const keyword of this.sentimentKeywords.negative) {
      if (messageLower.includes(keyword.toLowerCase())) {
        negativeScore++;
      }
    }

    // Check positive
    let positiveScore = 0;
    for (const keyword of this.sentimentKeywords.positive) {
      if (messageLower.includes(keyword.toLowerCase())) {
        positiveScore++;
      }
    }

    if (negativeScore > positiveScore) return 'negative';
    if (positiveScore > 0) return 'positive';
    return 'neutral';
  }

  /**
   * Detect customer intent
   */
  detectIntent(message) {
    const messageLower = message.toLowerCase();

    // Ready to buy signals
    const buySignals = ['أبي', 'أبغى', 'أشتري', 'buy', 'purchase', 'order', 'reserve', 'أحجز'];
    if (buySignals.some(signal => messageLower.includes(signal))) {
      return 'ready_to_buy';
    }

    // Comparison intent
    const comparisonSignals = ['أفضل', 'better', 'vs', 'مقارنة', 'compare', 'difference', 'الفرق'];
    if (comparisonSignals.some(signal => messageLower.includes(signal))) {
      return 'comparison';
    }

    // Price inquiry
    const priceSignals = ['كم', 'السعر', 'price', 'cost', 'how much', 'بكم'];
    if (priceSignals.some(signal => messageLower.includes(signal))) {
      return 'price_inquiry';
    }

    // Research/browsing
    const browseSignals = ['عندكم', 'available', 'متوفر', 'موجود', 'have', 'stock'];
    if (browseSignals.some(signal => messageLower.includes(signal))) {
      return 'browse';
    }

    return 'general';
  }

  /**
   * Detect if customer is price sensitive
   */
  detectPriceSensitivity(profile) {
    const objections = profile.objections_raised || [];
    const priceObjections = objections.filter(obj => 
      obj.type === 'price' || 
      obj.message?.includes('غالي') || 
      obj.message?.includes('expensive')
    );
    
    return priceObjections.length > 0;
  }

  /**
   * Analyze common objections
   */
  analyzeObjections(objections) {
    const counts = {};
    objections.forEach(obj => {
      counts[obj.type] = (counts[obj.type] || 0) + 1;
    });
    
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }));
  }

  /**
   * Mark customer as needing follow-up
   */
  async markForFollowUp(instagramId, reason) {
    try {
      const profile = await this.getOrCreateProfile(instagramId);
      if (!profile) return;

      await supabase
        .from('customer_profiles')
        .update({
          needs_follow_up: true,
          agent_notes: `Follow-up needed: ${reason}`,
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id);

      console.log(`🔔 Marked ${instagramId} for follow-up: ${reason}`);
    } catch (error) {
      console.error('Error marking for follow-up:', error);
    }
  }
}

// Export singleton instance
const customerProfiler = new CustomerProfiler();
module.exports = customerProfiler;
