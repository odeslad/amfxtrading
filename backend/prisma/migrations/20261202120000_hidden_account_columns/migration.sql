-- Spec 069: Journal › Accounts columns turned off.
ALTER TABLE "settings_display"
ADD COLUMN "hiddenAccountColumns" TEXT[] DEFAULT ARRAY[]::TEXT[];
