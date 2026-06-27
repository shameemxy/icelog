import { createClient } from '@supabase/supabase-js'

// You will get these two URLs from your Supabase Dashboard:
// Settings -> API -> Project URL & Project API Keys (anon/public)
const supabaseUrl = 'https://eldxnviykghsoaeamcvx.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsZHhudml5a2doc29hZWFtY3Z4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIxOTMyNjAsImV4cCI6MjA5Nzc2OTI2MH0.j0QOMC_qtelv8bItg_hS01ugr9K2HSfJwo10w50ejmE'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)