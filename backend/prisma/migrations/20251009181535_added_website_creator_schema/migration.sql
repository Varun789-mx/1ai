-- CreateEnum
CREATE TYPE "public"."ToolCall" AS ENUM ('CREATE_FILE', 'UPDATE_FILE', 'DELETE_FILE', 'GET_FILE', 'CREATE_DIRECTORY', 'RUN_SCRIPT');

-- CreateEnum
CREATE TYPE "public"."WebsiteCreatorRole" AS ENUM ('USER', 'ASSISTANT');

-- CreateEnum
CREATE TYPE "public"."WebsiteCreatorType" AS ENUM ('TOOL_CALL', 'TEXT_MESSAGE', 'USER_CODE_UPDATE');

-- AlterEnum
ALTER TYPE "public"."ExecutionType" ADD VALUE 'WEBSITE_CREATOR';

-- CreateTable
CREATE TABLE "public"."WebsiteCreator" (
    "id" TEXT NOT NULL,
    "initialPrompt" TEXT NOT NULL,

    CONSTRAINT "WebsiteCreator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WebsiteCreatorMessage" (
    "id" TEXT NOT NULL,
    "websiteCreatorId" TEXT NOT NULL,
    "type" "public"."WebsiteCreatorType" NOT NULL,
    "role" "public"."WebsiteCreatorRole" NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "contents" TEXT NOT NULL,
    "toolCall" "public"."ToolCall",

    CONSTRAINT "WebsiteCreatorMessage_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."WebsiteCreatorMessage" ADD CONSTRAINT "WebsiteCreatorMessage_websiteCreatorId_fkey" FOREIGN KEY ("websiteCreatorId") REFERENCES "public"."WebsiteCreator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
