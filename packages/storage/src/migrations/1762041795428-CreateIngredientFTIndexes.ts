import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateIngredientFTIndexes1762041795428
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        create index ingredient_fts_en_idx on ingredient using gin (text_searchable_en);
        create index ingredient_fts_pt_idx on ingredient using gin (text_searchable_pt);
      `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        drop index ingredient_fts_en_idx;
        drop index ingredient_fts_pt_idx;
      `);
  }
}
