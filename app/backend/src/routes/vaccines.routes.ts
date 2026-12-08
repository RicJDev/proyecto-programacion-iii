import { Router } from "express";
import { getVaccines } from "../controllers/vaccine";

const router = Router()

router.get('/', getVaccines)

export default router
