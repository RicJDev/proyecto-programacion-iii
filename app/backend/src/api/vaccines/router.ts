import { Router } from "express";
import { getVaccines } from "./controller/getVaccines";

const router = Router()

router.get('/', getVaccines)

export default router
