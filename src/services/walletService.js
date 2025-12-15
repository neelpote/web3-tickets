import { ethers } from 'ethers';
import CryptoJS from 'crypto-js';

export class WalletService {
  // Generate a new wallet
  static generateWallet() {
    const wallet = ethers.Wallet.createRandom();
    return {
      address: wallet.address,
      privateKey: wallet.privateKey,
      publicKey: wallet.publicKey,
      mnemonic: wallet.mnemonic?.phrase
    };
  }

  // Encrypt private key with user's email as password
  static encryptPrivateKey(privateKey, email) {
    const password = this.generatePassword(email);
    return CryptoJS.AES.encrypt(privateKey, password).toString();
  }

  // Decrypt private key with user's email
  static decryptPrivateKey(encryptedPrivateKey, email) {
    try {
      const password = this.generatePassword(email);
      const bytes = CryptoJS.AES.decrypt(encryptedPrivateKey, password);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Failed to decrypt private key:', error);
      return null;
    }
  }

  // Generate a consistent password from email
  static generatePassword(email) {
    // Use a combination of email and a secret salt
    const salt = process.env.REACT_APP_ENCRYPTION_SALT || 'web3-tickets-salt-2024';
    return CryptoJS.SHA256(email + salt).toString();
  }

  // Create wallet from private key
  static createWalletFromPrivateKey(privateKey) {
    try {
      return new ethers.Wallet(privateKey);
    } catch (error) {
      console.error('Failed to create wallet from private key:', error);
      return null;
    }
  }

  // Validate wallet address
  static isValidAddress(address) {
    return ethers.isAddress(address);
  }

  // Get wallet balance (for future use)
  static async getBalance(address, provider) {
    try {
      const balance = await provider.getBalance(address);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('Failed to get balance:', error);
      return '0';
    }
  }
}