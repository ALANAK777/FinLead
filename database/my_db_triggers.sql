-- Database Triggers for Finmate Application
-- These triggers provide automatic functionality for database operations

-- =====================================================================
-- TRIGGER 1: Goal Achievement Status Update
-- =====================================================================
-- Function: update_goal_achievement_status (already exists in my_db_functions.sql)
-- Purpose: Automatically updates achievement status when goal amount changes

CREATE OR REPLACE TRIGGER trigger_update_goal_achievement_status
    BEFORE UPDATE ON financial_goals
    FOR EACH ROW
    EXECUTE FUNCTION update_goal_achievement_status();

-- =====================================================================
-- TRIGGER 2: Profile Updated At Timestamp
-- =====================================================================
-- Function: update_updated_at_column (already exists in my_db_functions.sql)
-- Purpose: Automatically updates the updated_at timestamp on profile changes

CREATE OR REPLACE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================================
-- Additional Triggers for Enhanced Functionality
-- =====================================================================

-- Note: The following triggers reference functions that are available in my_db_functions.sql:
-- 1. update_goal_achievement_status - Handles goal completion logic
-- 2. update_updated_at_column - Manages timestamp updates

-- These triggers are enabled and provide:
-- - Automatic goal achievement detection
-- - Timestamp management for profile updates
-- - Data consistency and validation

-- =====================================================================
-- Trigger Management Commands
-- =====================================================================

-- To disable a trigger (if needed):
-- ALTER TABLE financial_goals DISABLE TRIGGER trigger_update_goal_achievement_status;

-- To enable a trigger:
-- ALTER TABLE financial_goals ENABLE TRIGGER trigger_update_goal_achievement_status;

-- To check trigger status:
-- SELECT trigger_name, event_manipulation, event_object_table, action_statement
-- FROM information_schema.triggers 
-- WHERE trigger_schema = 'public';
