/**
 * Authentication Helper for Admin Dashboard
 * 
 * Simple authentication using Supabase Auth
 */

import supabase from './supabaseClient';

interface AuthUser {
  id: string;
  email: string;
  created_at: string;
}

class AuthHelper {
  /**
   * Sign up a new user
   */
  async signUp(email: string, password: string): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        return {
          success: true,
          user: {
            id: data.user.id,
            email: data.user.email || '',
            created_at: data.user.created_at,
          },
        };
      }

      return { success: false, error: 'Unknown error during signup' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Sign in an existing user
   */
  async signIn(email: string, password: string): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        return {
          success: true,
          user: {
            id: data.user.id,
            email: data.user.email || '',
            created_at: data.user.created_at,
          },
        };
      }

      return { success: false, error: 'Unknown error during signin' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Sign out the current user
   */
  async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get the current authenticated user
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        return {
          id: user.id,
          email: user.email || '',
          created_at: user.created_at,
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Verify if a user session is valid
   */
  async verifySession(token: string): Promise<boolean> {
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      return !error && !!user;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
const authHelper = new AuthHelper();
export default authHelper;
