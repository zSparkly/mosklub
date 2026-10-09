CREATE UNIQUE INDEX "Player_single_owner" ON "Player" (role) WHERE role = 'OWNER';
