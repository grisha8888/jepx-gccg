#!/usr/bin/env node
/**
 * Fix the test user password by using Better Auth's API directly
 */

import { authClient } from './lib/auth-client.ts';

async function fixTestUser() {
  console.log('Fixing test user password...');

  try {
    // Better Auth doesn't expose a direct user creation API with password hashing
    // We need to use the sign up endpoint
    const result = await authClient.signUp.email({
      email: 'test@nocodegdn.com',
      password: '123123123',
      name: 'Test User',
    });

    if (result.error) {
      console.log('Error creating user:', result.error);
      console.log('User may already exist - trying to update...');

      // Try to sign in with existing user
      const signInResult = await authClient.signIn.email({
        email: 'test@nocodegdn.com',
        password: '123123123',
      });

      if (signInResult.error) {
        console.log('Sign in also failed:', signInResult.error);
        console.log('The test user exists but password hash is incompatible.');
        console.log('This is expected - manual password hashing differs from Better Auth.');
      } else {
        console.log('✓ Successfully signed in with existing user!');
      }
    } else {
      console.log('✓ Successfully created test user with proper password hash!');
      console.log('Email: test@nocodegdn.com');
      console.log('Password: 123123123');
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

fixTestUser();
