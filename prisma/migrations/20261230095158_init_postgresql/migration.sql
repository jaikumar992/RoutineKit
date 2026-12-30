-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopConfig" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "storeName" TEXT NOT NULL DEFAULT 'My Shopify Store',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "activeTemplateId" TEXT NOT NULL DEFAULT 'botanical-glow',
    "buttonText" TEXT NOT NULL DEFAULT 'Find My Routine',
    "widgetPlacement" TEXT NOT NULL DEFAULT 'floating-and-section',
    "allowProductSwap" BOOLEAN NOT NULL DEFAULT true,
    "allowSaveShare" BOOLEAN NOT NULL DEFAULT true,
    "showMorningEvening" BOOLEAN NOT NULL DEFAULT true,
    "autoExcludeOutOfStock" BOOLEAN NOT NULL DEFAULT true,
    "budgetFlexibilityPct" INTEGER NOT NULL DEFAULT 15,
    "maxStepsPerRoutine" INTEGER NOT NULL DEFAULT 6,
    "appearanceJson" TEXT NOT NULL DEFAULT '{}',
    "quizIntroTitle" TEXT NOT NULL DEFAULT 'Build Your Personal Routine',
    "quizIntroSubtitle" TEXT NOT NULL DEFAULT 'Answer a few quick questions to get a curated morning and evening regimen tailored to your goals.',
    "contactEmail" TEXT,
    "isDemoMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Routine" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'skincare',
    "templateId" TEXT NOT NULL DEFAULT 'botanical-glow',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "goalTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "budgetTier" TEXT NOT NULL DEFAULT 'mid',
    "timeOfDay" TEXT NOT NULL DEFAULT 'both',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "completions" INTEGER NOT NULL DEFAULT 0,
    "conversions" INTEGER NOT NULL DEFAULT 0,
    "revenueCents" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Routine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineStep" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "stepName" TEXT NOT NULL,
    "slotLabel" TEXT NOT NULL DEFAULT 'Step',
    "instructions" TEXT NOT NULL DEFAULT '',
    "timeOfDay" TEXT NOT NULL DEFAULT 'both',
    "isOptional" BOOLEAN NOT NULL DEFAULT false,
    "shopifyProductId" TEXT,
    "shopifyVariantId" TEXT,
    "productTitle" TEXT,
    "productHandle" TEXT,
    "productImageUrl" TEXT,
    "productPriceCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "alternativeIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoutineStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizQuestion" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "questionKey" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'single',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "weight" INTEGER NOT NULL DEFAULT 20,
    "optionsJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuizQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductMapping" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "shopifyProductId" TEXT NOT NULL,
    "shopifyVariantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "handle" TEXT NOT NULL DEFAULT '',
    "vendor" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "priceCents" INTEGER NOT NULL DEFAULT 0,
    "compareAtCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "available" BOOLEAN NOT NULL DEFAULT true,
    "inventoryQuantity" INTEGER,
    "category" TEXT NOT NULL DEFAULT 'skincare',
    "slotType" TEXT NOT NULL DEFAULT 'treatment',
    "timeOfDay" TEXT NOT NULL DEFAULT 'both',
    "goals" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skinOrHairTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "budgetTier" TEXT NOT NULL DEFAULT 'mid',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "priority" INTEGER NOT NULL DEFAULT 50,
    "ruleNotes" TEXT NOT NULL DEFAULT '',
    "excludeIfTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedRoutine" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "shareToken" TEXT NOT NULL,
    "customerName" TEXT,
    "customerEmail" TEXT,
    "routineTitle" TEXT NOT NULL DEFAULT 'My Personal Routine',
    "category" TEXT NOT NULL DEFAULT 'skincare',
    "budgetTier" TEXT NOT NULL DEFAULT 'mid',
    "answersJson" TEXT NOT NULL DEFAULT '{}',
    "amStepsJson" TEXT NOT NULL DEFAULT '[]',
    "pmStepsJson" TEXT NOT NULL DEFAULT '[]',
    "totalPriceCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "addedToCart" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedRoutine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalyticsEvent" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "routineId" TEXT,
    "category" TEXT,
    "valueCents" INTEGER NOT NULL DEFAULT 0,
    "metadataJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Session_shop_idx" ON "Session"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "ShopConfig_shop_key" ON "ShopConfig"("shop");

-- CreateIndex
CREATE INDEX "Routine_shop_status_idx" ON "Routine"("shop", "status");

-- CreateIndex
CREATE INDEX "Routine_shop_category_idx" ON "Routine"("shop", "category");

-- CreateIndex
CREATE UNIQUE INDEX "Routine_shop_slug_key" ON "Routine"("shop", "slug");

-- CreateIndex
CREATE INDEX "RoutineStep_shop_routineId_idx" ON "RoutineStep"("shop", "routineId");

-- CreateIndex
CREATE INDEX "RoutineStep_routineId_position_idx" ON "RoutineStep"("routineId", "position");

-- CreateIndex
CREATE INDEX "QuizQuestion_shop_position_idx" ON "QuizQuestion"("shop", "position");

-- CreateIndex
CREATE UNIQUE INDEX "QuizQuestion_shop_questionKey_key" ON "QuizQuestion"("shop", "questionKey");

-- CreateIndex
CREATE INDEX "ProductMapping_shop_category_idx" ON "ProductMapping"("shop", "category");

-- CreateIndex
CREATE INDEX "ProductMapping_shop_available_idx" ON "ProductMapping"("shop", "available");

-- CreateIndex
CREATE UNIQUE INDEX "ProductMapping_shop_shopifyVariantId_key" ON "ProductMapping"("shop", "shopifyVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedRoutine_shareToken_key" ON "SavedRoutine"("shareToken");

-- CreateIndex
CREATE INDEX "SavedRoutine_shop_createdAt_idx" ON "SavedRoutine"("shop", "createdAt");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_shop_eventType_createdAt_idx" ON "AnalyticsEvent"("shop", "eventType", "createdAt");

-- AddForeignKey
ALTER TABLE "RoutineStep" ADD CONSTRAINT "RoutineStep_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "Routine"("id") ON DELETE CASCADE ON UPDATE CASCADE;
