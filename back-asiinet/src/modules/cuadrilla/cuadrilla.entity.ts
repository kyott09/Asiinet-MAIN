import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../user/user.entity.js";

@Entity("cuadrillas")
export class Cuadrilla {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", unique: true })
  nombre!: string;

  @Column({ type: "text", nullable: true })
  descripcion!: string | null;

  @Column({ type: "boolean", default: true })
  activa!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToMany(() => User, (user) => user.cuadrilla)
  empleados!: User[];
}
