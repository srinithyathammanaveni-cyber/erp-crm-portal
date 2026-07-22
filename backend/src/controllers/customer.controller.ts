import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/ApiError";
import { CreateCustomerInput, UpdateCustomerInput } from "../validators/customer.validator";

// POST /api/customers
export async function createCustomer(req: Request, res: Response) {
  const data = req.body as CreateCustomerInput;

  const customer = await prisma.customer.create({
    data: {
      name: data.name,
      mobile: data.mobile,
      email: data.email || null,
      businessName: data.businessName || null,
      gstNumber: data.gstNumber || null,
      customerType: data.customerType,
      address: data.address || null,
      status: data.status || "LEAD",
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      notes: data.notes || null,
      createdById: req.user!.userId,
    },
  });

  res.status(201).json({ success: true, data: customer });
}

// GET /api/customers?page=&limit=&search=&status=&customerType=
export async function listCustomers(req: Request, res: Response) {
  const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt((req.query.limit as string) || "10", 10), 1), 100);
  const search = (req.query.search as string) || "";
  const status = req.query.status as string | undefined;
  const customerType = req.query.customerType as string | undefined;

  const where: Prisma.CustomerWhereInput = {
    ...(status ? { status: status as any } : {}),
    ...(customerType ? { customerType: customerType as any } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { mobile: { contains: search, mode: "insensitive" } },
            { businessName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, customers] = await prisma.$transaction([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  res.json({
    success: true,
    data: customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// GET /api/customers/:id
export async function getCustomer(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: {
      followUpNotes: { orderBy: { createdAt: "desc" }, include: { createdBy: { select: { name: true } } } },
      challans: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!customer) {
    throw ApiError.notFound("Customer not found");
  }

  res.json({ success: true, data: customer });
}

// PATCH /api/customers/:id
export async function updateCustomer(req: Request, res: Response) {
  const data = req.body as UpdateCustomerInput;
  const existing = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    throw ApiError.notFound("Customer not found");
  }

  const customer = await prisma.customer.update({
    where: { id: req.params.id },
    data: {
      ...data,
      email: data.email !== undefined ? data.email || null : undefined,
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
    },
  });

  res.json({ success: true, data: customer });
}

// POST /api/customers/:id/follow-up-notes
export async function addFollowUpNote(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!customer) {
    throw ApiError.notFound("Customer not found");
  }

  const note = await prisma.followUpNote.create({
    data: {
      customerId: customer.id,
      note: req.body.note,
      createdById: req.user!.userId,
    },
  });

  res.status(201).json({ success: true, data: note });
}
