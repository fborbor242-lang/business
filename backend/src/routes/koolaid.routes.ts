import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import {
  getFlavours, createFlavour,
  getBottleConfigs, createBottleConfig, updateBottleConfig,
  getCartonPurchases, recordCartonPurchase,
  getRawInventory,
  getProductions, recordProduction,
} from '../controllers/koolaid.controller';

const router = Router();
router.use(authenticate);

router.get('/flavours', getFlavours);
router.post('/flavours', requireAdmin, createFlavour);

router.get('/configs', getBottleConfigs);
router.post('/configs', requireAdmin, createBottleConfig);
router.put('/configs/:id', requireAdmin, updateBottleConfig);

router.get('/purchases', requireAdmin, getCartonPurchases);
router.post('/purchases', requireAdmin, recordCartonPurchase);

router.get('/raw-inventory', requireAdmin, getRawInventory);

router.get('/productions', requireAdmin, getProductions);
router.post('/productions', requireAdmin, recordProduction);

export default router;
