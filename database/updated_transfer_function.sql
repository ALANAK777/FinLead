-- Updated Function to transfer funds between goals atomically with target amount validation
CREATE OR REPLACE FUNCTION transfer_goal_funds(
  from_goal_id BIGINT,
  to_goal_id BIGINT,
  transfer_amount NUMERIC,
  transfer_user_id UUID
) RETURNS VOID AS $$
DECLARE
  source_goal_title TEXT;
  dest_goal_title TEXT;
  dest_current_amount NUMERIC;
  dest_target_amount NUMERIC;
  current_timestamp TIMESTAMPTZ;
BEGIN
  -- Set the timestamp for consistent logging
  current_timestamp := timezone('utc'::text, now());
  
  -- Get goal titles and amounts for validation and logging
  SELECT title INTO source_goal_title FROM financial_goals WHERE id = from_goal_id;
  SELECT title, current_amount, target_amount 
  INTO dest_goal_title, dest_current_amount, dest_target_amount 
  FROM financial_goals WHERE id = to_goal_id;
  
  -- Check if source goal exists and has sufficient funds
  IF NOT EXISTS(SELECT 1 FROM financial_goals WHERE id = from_goal_id AND current_amount >= transfer_amount) THEN
    RAISE EXCEPTION 'Insufficient funds in source goal or goal does not exist';
  END IF;
  
  -- Check if destination goal exists
  IF NOT EXISTS(SELECT 1 FROM financial_goals WHERE id = to_goal_id) THEN
    RAISE EXCEPTION 'Destination goal does not exist';
  END IF;
  
  -- Check if transfer would exceed destination goal's target amount
  IF (dest_current_amount + transfer_amount) > dest_target_amount THEN
    RAISE EXCEPTION 'Transfer would exceed destination goal target. Maximum transferable amount is %', 
    (dest_target_amount - dest_current_amount);
  END IF;
  
  -- Perform atomic transfer
  UPDATE financial_goals 
  SET current_amount = current_amount - transfer_amount 
  WHERE id = from_goal_id;
  
  UPDATE financial_goals 
  SET current_amount = current_amount + transfer_amount 
  WHERE id = to_goal_id;
  
  -- Log the transfer in goal tracking
  INSERT INTO goal_tracking (
    user_id, 
    goal_id, 
    contribution_amount, 
    note, 
    contributed_at, 
    contribution_source
  ) VALUES (
    transfer_user_id,
    from_goal_id,
    -transfer_amount,
    'Transfer to ' || dest_goal_title,
    current_timestamp,
    'transfer_out'
  );
  
  INSERT INTO goal_tracking (
    user_id, 
    goal_id, 
    contribution_amount, 
    note, 
    contributed_at, 
    contribution_source
  ) VALUES (
    transfer_user_id,
    to_goal_id,
    transfer_amount,
    'Transfer from ' || source_goal_title,
    current_timestamp,
    'transfer_in'
  );
END;
$$ LANGUAGE plpgsql;