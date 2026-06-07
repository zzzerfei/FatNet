import { Module } from "@nestjs/common";
import { ModelController } from "./model.controller";
import { ModelService } from "./model.service";
import { CryptoService } from "./crypto.service";

@Module({
  controllers: [ModelController],
  providers: [ModelService, CryptoService],
  exports: [ModelService, CryptoService],
})
export class ModelModule {}