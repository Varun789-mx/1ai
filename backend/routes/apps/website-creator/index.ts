import { Router } from "express";
import z from "zod";

const router = Router()

const WebsiteCreationSchema = z.object({
    prompt: z.string()
})

router.post("/", (req, res) => {
    const {success, data} = WebsiteCreationSchema.safeParse(req.body);

    if (!success) {
        res.status(411).json({
            message: "Incorrect inputs"
        })
        return
    }

    console.log(data?.prompt);

    res.json({
        message: "hi tere"
    })

})

export default router;