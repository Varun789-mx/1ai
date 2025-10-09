import { Router } from "express";
import z from "zod";
import { createCompletion } from "../../../openrouter";
import { Role } from "../../../types";
import { SYSTEM_PROMPT } from "./prompts";
import { DeleteFileToolSchema } from "./tools/deleteFile";
import { CreateFileToolSchema } from "./tools/createFile";
import { UpdateFileToolSchema } from "./tools/updateFile";

const router = Router()

const WebsiteCreationSchema = z.object({
    prompt: z.string()
})

const MODEL = "gpt-5";

router.post("/", async (req, res) => {
    const {success, data} = WebsiteCreationSchema.safeParse(req.body);

    if (!success) {
        res.status(411).json({
            message: "Incorrect inputs"
        })
        return
    }    
    // Set proper SSE headers
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    
    let message = "";
    
    try {
        await createCompletion([{
            role: Role.User,
            content: data.prompt
        }], MODEL, (chunk: string) => {
            message += chunk;
            // Format as proper SSE data
            res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
        }, SYSTEM_PROMPT, [CreateFileToolSchema, UpdateFileToolSchema, DeleteFileToolSchema]);
        
        // Send completion signal
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        
    } catch (error) {
        console.error("Error in completion:", error);
        res.write(`data: ${JSON.stringify({ error: "Failed to generate response" })}\n\n`);
    } finally {
        res.end(); // Always end the response
    }

})

export default router;