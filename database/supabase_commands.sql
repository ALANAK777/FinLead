-- Run these commands one by one in your Supabase SQL Editor

-- 1. Drop existing function first
DROP FUNCTION IF EXISTS get_active_goals_with_distribution(UUID);

-- 2. Create the correct function
CREATE OR REPLACE FUNCTION get_active_goals_with_distribution(p_user_id UUID)
RETURNS TABLE (
  goal_id BIGINT,
  title TEXT,
  target_amount NUMERIC,
  current_amount NUMERIC,
  target_date DATE,
  is_achieved BOOLEAN,
  priority_level INTEGER,
  created_at TIMESTAMPTZ,
  distribution_percentage NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    fg.id AS goal_id,
    fg.title,
    fg.target_amount,
    fg.current_amount,
    fg.target_date,
    fg.is_achieved,
    fg.priority_level,
    fg.created_at,
    COALESCE(gd.distribution_percentage, 0::numeric) AS distribution_percentage
  FROM financial_goals fg
  LEFT JOIN goal_distributions gd ON (
    fg.id = gd.goal_id 
    AND gd.user_id = p_user_id 
    AND gd.is_active = true
  )
  WHERE fg.user_id = p_user_id 
    AND fg.is_achieved = false
  ORDER BY fg.priority_level DESC, fg.created_at ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Enable RLS on goal_distributions
ALTER TABLE goal_distributions ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies
CREATE POLICY "Users can view their own goal distributions" 
ON goal_distributions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own goal distributions" 
ON goal_distributions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own goal distributions" 
ON goal_distributions FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own goal distributions" 
ON goal_distributions FOR DELETE 
USING (auth.uid() = user_id);