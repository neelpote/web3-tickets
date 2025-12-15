import { supabase } from '../lib/supabase';
import { WalletService } from './walletService';

export class UserService {
  // Create or get user from Supabase
  static async createOrGetUser(privyUser) {
    try {
      const email = privyUser.email?.address;
      const privyUserId = privyUser.id;

      if (!email) {
        throw new Error('No email found in Privy user');
      }

      // First, check if user already exists
      const { data: existingUser, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        // PGRST116 is "not found" error, which is expected for new users
        throw fetchError;
      }

      if (existingUser) {
        // User exists, update privy_user_id if needed
        if (existingUser.privy_user_id !== privyUserId) {
          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({ 
              privy_user_id: privyUserId,
              updated_at: new Date().toISOString()
            })
            .eq('email', email)
            .select()
            .single();

          if (updateError) throw updateError;
          return updatedUser;
        }
        return existingUser;
      }

      // User doesn't exist, create new user with wallet
      const wallet = WalletService.generateWallet();
      const encryptedPrivateKey = WalletService.encryptPrivateKey(wallet.privateKey, email);

      const { data: newUser, error: insertError } = await supabase
        .from('users')
        .insert({
          email,
          privy_user_id: privyUserId,
          wallet_address: wallet.address,
          encrypted_private_key: encryptedPrivateKey,
          public_key: wallet.publicKey,
          is_verified: false
        })
        .select()
        .single();

      if (insertError) throw insertError;

      console.log('New user created with wallet:', {
        email,
        walletAddress: wallet.address,
        publicKey: wallet.publicKey
      });

      return newUser;
    } catch (error) {
      console.error('Error in createOrGetUser:', error);
      throw error;
    }
  }

  // Get user by email
  static async getUserByEmail(email) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error getting user by email:', error);
      return null;
    }
  }

  // Get user's decrypted private key
  static async getUserPrivateKey(email) {
    try {
      const user = await this.getUserByEmail(email);
      if (!user) return null;

      return WalletService.decryptPrivateKey(user.encrypted_private_key, email);
    } catch (error) {
      console.error('Error getting user private key:', error);
      return null;
    }
  }

  // Update user verification status
  static async updateUserVerification(email, isVerified) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ 
          is_verified: isVerified,
          updated_at: new Date().toISOString()
        })
        .eq('email', email)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating user verification:', error);
      throw error;
    }
  }

  // Get user's wallet instance
  static async getUserWallet(email) {
    try {
      const privateKey = await this.getUserPrivateKey(email);
      if (!privateKey) return null;

      return WalletService.createWalletFromPrivateKey(privateKey);
    } catch (error) {
      console.error('Error getting user wallet:', error);
      return null;
    }
  }

  // Update user's last login
  static async updateLastLogin(email) {
    try {
      const { error } = await supabase
        .from('users')
        .update({ updated_at: new Date().toISOString() })
        .eq('email', email);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }
}