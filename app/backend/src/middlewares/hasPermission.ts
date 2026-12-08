import type { NextFunction, Request, Response } from 'express'

export function hasPermission(_permission: string) {
  //

  return (_req: Request, _res: Response, next: NextFunction) => {
    next()
  }
}
