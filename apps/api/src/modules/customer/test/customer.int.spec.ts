import type { NestExpressApplication } from '@nestjs/platform-express';
import { signIn } from '../../../../test/setup/accounts.js';
import type { Browser } from '../../../../test/setup/accounts.js';
import { useTestInfrastructure } from '../../../../test/setup/test-environment.js';

const address = (name: string) => ({
  fullName: name,
  phone: '0901 234 567',
  province: 'Hà Nội',
  ward: 'Phường Cầu Giấy',
  streetLine: '1 Duy Tân',
});

describe('Hồ sơ và địa chỉ', () => {
  let app: NestExpressApplication;
  let a: Browser;
  let b: Browser;

  beforeAll(async () => {
    useTestInfrastructure();
    // AppModule đọc biến môi trường ngay khi được import, nên chỉ import sau khi đặt biến.
    const { createTestApp } =
      await import('../../../../test/setup/create-test-app.js');
    app = await createTestApp();
    a = (await signIn(app, 'a@example.com')).client;
    b = (await signIn(app, 'b@example.com')).client;
  });
  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  const addresses = async (client: Browser) =>
    (await client.get('/api/v1/me/addresses').expect(200)).body.items as {
      id: string;
      fullName: string;
      isDefault: boolean;
    }[];
  const clearAddresses = async (client: Browser) => {
    for (const { id } of await addresses(client)) {
      await client.delete(`/api/v1/me/addresses/${id}`).expect(204);
    }
  };

  describe('hồ sơ', () => {
    it('sửa rồi đọc lại thấy giá trị mới', async () => {
      await a
        .patch('/api/v1/me')
        .send({ fullName: 'An Nguyễn', phone: '0912-345-678' })
        .expect(200);

      const res = await a.get('/api/v1/me').expect(200);

      expect(res.body).toMatchObject({
        email: 'a@example.com',
        fullName: 'An Nguyễn',
        phone: '0912345678',
      });
    });

    it('B chỉ đọc được hồ sơ của B', async () => {
      const res = await b.get('/api/v1/me').expect(200);
      expect(res.body).toMatchObject({ email: 'b@example.com', phone: null });
    });

    it('từ chối số điện thoại sai', async () => {
      const res = await a
        .patch('/api/v1/me')
        .send({ phone: '123' })
        .expect(400);
      expect(res.body.errors[0].field).toBe('phone');
    });

    it('bỏ qua trường không thuộc hợp đồng như vai trò', async () => {
      await a
        .patch('/api/v1/me')
        .send({ roleId: 'x', email: 'khac@example.com' })
        .expect(200);
      const res = await a.get('/api/v1/me').expect(200);
      expect(res.body.email).toBe('a@example.com');
    });
  });

  describe('địa chỉ', () => {
    beforeEach(async () => {
      await clearAddresses(a);
      await clearAddresses(b);
    });

    it('địa chỉ đầu tiên tự làm mặc định, các địa chỉ sau thì không', async () => {
      await a.post('/api/v1/me/addresses').send(address('Một')).expect(201);
      await a.post('/api/v1/me/addresses').send(address('Hai')).expect(201);

      const list = await addresses(a);

      expect(list.map((item) => [item.fullName, item.isDefault])).toEqual([
        ['Một', true],
        ['Hai', false],
      ]);
    });

    it('B không đọc, sửa hay xóa được địa chỉ của A', async () => {
      const { body } = await a
        .post('/api/v1/me/addresses')
        .send(address('Của A'))
        .expect(201);

      expect(await addresses(b)).toEqual([]);
      await b
        .patch(`/api/v1/me/addresses/${body.id}`)
        .send({ fullName: 'Bị sửa' })
        .expect(404);
      await b.delete(`/api/v1/me/addresses/${body.id}`).expect(404);
      expect((await addresses(a))[0]!.fullName).toBe('Của A');
    });

    it('địa chỉ thứ 11 bị từ chối', async () => {
      for (let i = 1; i <= 10; i++) {
        await a
          .post('/api/v1/me/addresses')
          .send(address(`Địa chỉ ${i}`))
          .expect(201);
      }
      const res = await a
        .post('/api/v1/me/addresses')
        .send(address('Thứ 11'))
        .expect(409);
      expect(res.body.code).toBe('ADDRESS_LIMIT_REACHED');
    });

    it('nhiều yêu cầu cùng lúc không vượt giới hạn', async () => {
      for (let i = 1; i <= 8; i++) {
        await a
          .post('/api/v1/me/addresses')
          .send(address(`Địa chỉ ${i}`))
          .expect(201);
      }

      const results = await Promise.all(
        Array.from({ length: 5 }, (_, i) =>
          a.post('/api/v1/me/addresses').send(address(`Song song ${i}`)),
        ),
      );

      expect(results.filter((res) => res.status === 201)).toHaveLength(2);
      expect(await addresses(a)).toHaveLength(10);
    });

    it('đổi mặc định cùng lúc vẫn chỉ còn một mặc định', async () => {
      for (let i = 1; i <= 4; i++) {
        await a
          .post('/api/v1/me/addresses')
          .send(address(`Địa chỉ ${i}`))
          .expect(201);
      }
      const list = await addresses(a);

      await Promise.all(
        list.map((item) =>
          a
            .patch(`/api/v1/me/addresses/${item.id}`)
            .send({ isDefault: true })
            .expect(200),
        ),
      );

      const after = await addresses(a);
      expect(after.filter((item) => item.isDefault)).toHaveLength(1);
    });

    it('xóa địa chỉ mặc định thì địa chỉ còn lại trở thành mặc định', async () => {
      const first = (
        await a.post('/api/v1/me/addresses').send(address('Một')).expect(201)
      ).body;
      await a.post('/api/v1/me/addresses').send(address('Hai')).expect(201);

      await a.delete(`/api/v1/me/addresses/${first.id}`).expect(204);

      const list = await addresses(a);
      expect(list).toHaveLength(1);
      expect(list[0]).toMatchObject({ fullName: 'Hai', isDefault: true });
    });

    it('sửa địa chỉ không đụng tới người khác', async () => {
      const { body } = await a
        .post('/api/v1/me/addresses')
        .send(address('Cũ'))
        .expect(201);

      const res = await a
        .patch(`/api/v1/me/addresses/${body.id}`)
        .send({ streetLine: '99 Trần Duy Hưng' })
        .expect(200);

      expect(res.body.streetLine).toBe('99 Trần Duy Hưng');
      expect(res.body.fullName).toBe('Cũ');
    });
  });
});
