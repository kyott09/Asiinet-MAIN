import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from "typeorm";
import { User } from "../user/user.entity.js";

@Entity("tareas")
export class Task {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 160 })
  client!: string;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "clientId" })
  clientUser!: User | null;

  @RelationId((task: Task) => task.clientUser)
  clientId!: number | null;

  @Column({ type: "varchar", length: 160, nullable: true })
  employee!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "employeeId" })
  employeeUser!: User | null;

  @RelationId((task: Task) => task.employeeUser)
  employeeId!: number | null;

  @Column({ type: "date" })
  createdAt!: string;

  @Column({ type: "date", nullable: true })
  dueDate!: string | null;

  @Column({ type: "date", nullable: true })
  visitDate!: string | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  visitTimeSlot!: string | null;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "varchar", length: 80 })
  service!: string;

  @Column({ type: "simple-json", nullable: true })
  serviceDetails!: Record<string, unknown> | null;

  @Column({ type: "simple-json", nullable: true })
  serviceAddress!: Record<string, unknown> | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  priority!: string | null;

  @Column({ type: "varchar", length: 40 })
  status!: string;
}