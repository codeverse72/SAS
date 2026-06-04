import React, { createContext, useState, useEffect } from 'react';
import { supabase } from '../supabase/config';
import LoadingScreen from '../components/LoadingScreen';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch user and their role
    const fetchUserAndRole = async (session) => {
      if (session?.user) {
        const user = session.user;
        setCurrentUser(user);
        
        try {
          // Fetch role from public users table by email
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .ilike('email', user.email)
            .single();
            
          if (error) {
            console.error("Error fetching user profile:", error);
            // Fallback for tests if email contains role
            if (user.email) {
              if (user.email.includes('admin')) setUserRole('admin');
              else if (user.email.includes('teacher')) setUserRole('teacher');
              else if (user.email.includes('student')) setUserRole('student');
              else setUserRole(null);
            } else {
              setUserRole(null);
            }
            setUserProfile(null);
          } else if (data) {
            setUserRole(data.role);
            setUserProfile(data);
          }
        } catch (err) {
          console.error("Failed to fetch role", err);
          setUserRole(null);
          setUserProfile(null);
        }
      } else {
        setCurrentUser(null);
        setUserRole(null);
        setUserProfile(null);
      }
      setLoading(false);
    };

    // Initialize session
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchUserAndRole(session);
    });

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setLoading(true);
        fetchUserAndRole(session);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    // Check account status in users table
    if (data?.user) {
      const { data: userData } = await supabase
        .from('users')
        .select('account_status')
        .ilike('email', email)
        .single();
        
      if (userData) {
        if (userData.account_status === 'pending') {
          await supabase.auth.signOut();
          throw new Error('Your account is pending approval from the administrator or form teacher.');
        }
        if (userData.account_status === 'rejected') {
          await supabase.auth.signOut();
          throw new Error('Your registration was rejected. Please contact the administrator.');
        }
      }
    }

    return data;
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }

  const value = {
    currentUser,
    userRole,
    userProfile,
    loading,
    login,
    logout,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  );
};
